const xlsx = require('xlsx');
const { parse } = require('csv-parse/sync');
const { Decimal } = require('../utils/decimal');
const logger = require('../config/logger');
const crypto = require('crypto');

class ParserService {
  /**
   * Detect column indices for required fields using fuzzy regex matching.
   * @param {Array} headers - First row of the file (column names)
   * @returns {Object} - { accountIdIndex, accountNameIndex, balanceIndex }
   */
  detectColumns(headers) {
    const patterns = {
      accountId: /^(acc|gl|ledger|acct).*(id|no|code|number)$/i,
      accountName: /^(acc|gl).*(name|desc|description|title)$/i,
      balance: /^(bal|amount|curr|current).*(ance|amt|val|value)$/i,
    };

    const indices = {
      accountIdIndex: -1,
      accountNameIndex: -1,
      balanceIndex: -1,
    };

    headers.forEach((header, idx) => {
      const str = String(header).trim();
      if (indices.accountIdIndex === -1 && patterns.accountId.test(str)) {
        indices.accountIdIndex = idx;
      } else if (indices.accountNameIndex === -1 && patterns.accountName.test(str)) {
        indices.accountNameIndex = idx;
      } else if (indices.balanceIndex === -1 && patterns.balance.test(str)) {
        indices.balanceIndex = idx;
      }
    });

    // Fallback: if not found, try exact column names common in Peachtree
    if (indices.accountIdIndex === -1) {
      indices.accountIdIndex = headers.findIndex(h =>
        ['Account ID', 'Account', 'Acct', 'GL Code'].includes(String(h).trim())
      );
    }
    if (indices.accountNameIndex === -1) {
      indices.accountNameIndex = headers.findIndex(h =>
        ['Account Name', 'Description', 'Account Description'].includes(String(h).trim())
      );
    }
    if (indices.balanceIndex === -1) {
      indices.balanceIndex = headers.findIndex(h =>
        ['Balance', 'Amount', 'Current Balance'].includes(String(h).trim())
      );
    }

    return indices;
  }

  /**
   * "Wash Cycle" – Clean and transform a raw cell value.
   * @param {any} value - Raw cell value from Excel/CSV
   * @returns {Decimal|null} - Cleaned Decimal value or null if unparseable
   */
  washValue(value) {
    if (value === null || value === undefined || value === '') {
      return null;
    }

    // Convert to string
    let str = String(value).trim();

    // Remove currency symbols, commas, and non-breaking spaces
    str = str.replace(/[$\u00A0\u202F,\s]/g, '');

    // Handle accounting parentheses: (500.00) → -500.00
    const isParenthesesNegative = /^\(.*\)$/.test(str);
    if (isParenthesesNegative) {
      str = str.slice(1, -1);
    }

    // Remove any remaining non-numeric characters except period and minus
    str = str.replace(/[^0-9.-]/g, '');

    // Parse to Decimal
    try {
      let decimal = new Decimal(str);
      if (isParenthesesNegative) {
        decimal = decimal.negated();
      }
      return decimal;
    } catch (e) {
      logger.warn(`Failed to parse value: "${value}"`);
      return null;
    }
  }

  /**
   * Parse Excel file buffer and return rows.
   */
  parseExcel(buffer) {
    const workbook = xlsx.read(buffer, { type: 'buffer' });
    const sheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];
    const rows = xlsx.utils.sheet_to_json(sheet, { header: 1 });
    return rows;
  }

  /**
   * Parse CSV file buffer and return rows.
   */
  parseCSV(buffer) {
    const content = buffer.toString('utf8');
    // Remove BOM if present
    const cleanContent = content.replace(/^\uFEFF/, '');
    const records = parse(cleanContent, {
      columns: false,
      skip_empty_lines: true,
      trim: true,
    });
    return records;
  }

  /**
   * Main parsing method: extract headers and data rows.
   * @param {Buffer} buffer - File buffer
   * @param {string} mimetype - File MIME type
   * @returns {Object} - { headers, rows, indices }
   */
  parseFile(buffer, mimetype) {
    let rows;
    if (mimetype.includes('csv')) {
      rows = this.parseCSV(buffer);
    } else {
      rows = this.parseExcel(buffer);
    }

    if (rows.length === 0) {
      throw new Error('File is empty');
    }

    const headers = rows[0];
    const dataRows = rows.slice(1).filter(row => row.some(cell => cell !== null && cell !== ''));

    const indices = this.detectColumns(headers);

    if (indices.accountIdIndex === -1 || indices.balanceIndex === -1) {
      throw new Error('Could not detect required columns (Account ID and Balance)');
    }

    return { headers, rows: dataRows, indices };
  }

  /**
   * Transform raw rows into staging entries.
   */
  transformRows(rows, indices, period, sourceFile) {
    const entries = [];

    for (const row of rows) {
      const accountId = String(row[indices.accountIdIndex] || '').trim();
      const accountName = indices.accountNameIndex !== -1
        ? String(row[indices.accountNameIndex] || '').trim()
        : '';
      const rawBalance = row[indices.balanceIndex];
      const balance = this.washValue(rawBalance);

      if (!accountId || balance === null) {
        logger.debug(`Skipping row: invalid accountId or balance`, { accountId, rawBalance });
        continue;
      }

      // Generate row hash for deduplication
      const hash = crypto.createHash('sha256')
        .update(`${accountId}|${period}|${balance.toString()}`)
        .digest('hex');

      entries.push({
        accountId,
        accountName,
        balance: balance.toNumber(),
        rowHash: hash,
      });
    }

    return entries;
  }
}

module.exports = new ParserService();