const PDFDocument = require('pdfkit');
const db = require('../config/database');
const logger = require('../config/logger');

const auditPackController = {
  /**
   * Generate a full audit pack for a period (existing functionality)
   */
  async generateAuditPack(req, res, next) {
    // This method would be implemented in auditPackService
    // For now, keep a placeholder or delegate to service
    try {
      const auditPackService = require('../services/auditPackService');
      const { period } = req.body;
      const result = await auditPackService.generateAuditPack(period, req.user.id);
      res.json({
        success: true,
        fileHash: result.fileHash,
        downloadUrl: `/api/v1/audit-pack/download/${path.basename(result.filePath)}`,
      });
    } catch (err) {
      next(err);
    }
  },

  /**
   * Generate a single‑SKU cost card report as a downloadable PDF.
   * Expects: { skuId, period } in the request body.
   */
  async generateSkuReport(req, res, next) {
    try {
      const { skuId, period } = req.body;

      // 1. Validate input
      if (!skuId || !period) {
        return res.status(400).json({ error: 'skuId and period are required' });
      }

      // 2. Fetch SKU master data
      const [skuRows] = await db.query(
        `SELECT sku_code, description, bph, preform_weight_grams 
         FROM sku_master WHERE id = ?`,
        [skuId]
      );
      if (!skuRows.length) {
        return res.status(404).json({ error: 'SKU not found' });
      }
      const sku = skuRows[0];

      // 3. Fetch cost allocations for the period
      const [costRows] = await db.query(
        `SELECT cost_pool, allocated_amount 
         FROM cost_allocations 
         WHERE sku_id = ? AND period = ?`,
        [skuId, period]
      );

      // Build a map of cost pool -> amount
      const costs = {
        DM: 0,
        DL: 0,
        FO: 0,
        SD: 0,
        ADMIN: 0
      };
      costRows.forEach(row => {
        if (costs.hasOwnProperty(row.cost_pool)) {
          costs[row.cost_pool] = parseFloat(row.allocated_amount) || 0;
        }
      });

      const totalCost = Object.values(costs).reduce((sum, val) => sum + val, 0);

      // 4. Selling price placeholder (replace with actual pricing logic)
      const sellingPrice = totalCost * 1.25;

      // 5. Create PDF document
      const doc = new PDFDocument({
        margin: 50,
        size: 'A4',
        info: {
          Title: `SKU Cost Card - ${sku.sku_code} - ${period}`,
          Author: 'South Spring Suite',
        }
      });

      // Set response headers for PDF download
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="SKU_${sku.sku_code}_CostCard_${period}.pdf"`);

      // Pipe the PDF stream directly to the HTTP response
      doc.pipe(res);

      // ----- PDF Content -----
      // Header
      doc.fontSize(22).font('Helvetica-Bold').text('South Spring Suite', { align: 'center' });
      doc.fontSize(12).font('Helvetica').text('Sovereign Costing Engine', { align: 'center' });
      doc.moveDown();
      doc.fontSize(16).text(`SKU Cost Card: ${sku.sku_code}`, { align: 'center' });
      doc.fontSize(11).text(`Period: ${period}`, { align: 'center' });
      doc.moveDown(2);

      // SKU Information
      doc.fontSize(12).font('Helvetica-Bold').text('Product Information');
      doc.fontSize(10).font('Helvetica').text(`Description: ${sku.description || 'N/A'}`);
      doc.text(`Rated Speed: ${sku.bph} bottles/hour`);
      doc.text(`Preform Weight: ${sku.preform_weight_grams} grams`);
      doc.moveDown();

      // Cost Breakdown Table
      doc.fontSize(12).font('Helvetica-Bold').text('Cost Breakdown (ETB per bottle)');
      doc.moveDown(0.5);

      const tableTop = doc.y;
      const col1X = 50;
      const col2X = 300;
      const col3X = 400;

      doc.fontSize(10).font('Helvetica-Bold');
      doc.text('Cost Pool', col1X, tableTop);
      doc.text('Amount (ETB)', col2X, tableTop, { width: 90, align: 'right' });
      doc.text('% of Total', col3X, tableTop, { width: 80, align: 'right' });

      doc.moveDown();
      let y = doc.y;
      doc.font('Helvetica');

      const pools = [
        { label: 'Direct Materials', key: 'DM' },
        { label: 'Direct Labour', key: 'DL' },
        { label: 'Factory Overhead', key: 'FO' },
        { label: 'Selling & Distribution', key: 'SD' },
        { label: 'Admin Overhead', key: 'ADMIN' }
      ];

      pools.forEach(pool => {
        const amount = costs[pool.key] || 0;
        const percentage = totalCost > 0 ? (amount / totalCost) * 100 : 0;
        doc.text(pool.label, col1X, y);
        doc.text(amount.toFixed(4), col2X, y, { width: 90, align: 'right' });
        doc.text(`${percentage.toFixed(1)}%`, col3X, y, { width: 80, align: 'right' });
        y = doc.y + 5;
      });

      // Total row
      doc.moveDown(0.5);
      doc.font('Helvetica-Bold');
      doc.text('TOTAL COST', col1X, y);
      doc.text(totalCost.toFixed(4), col2X, y, { width: 90, align: 'right' });
      doc.text('100%', col3X, y, { width: 80, align: 'right' });

      doc.moveDown(2);

      // Pricing Summary
      doc.fontSize(12).font('Helvetica-Bold').text('Pricing & Profitability');
      doc.fontSize(10).font('Helvetica');
      doc.text(`Selling Price (estimated): ${sellingPrice.toFixed(2)} ETB`);
      const margin = sellingPrice > 0 ? ((sellingPrice - totalCost) / sellingPrice) * 100 : 0;
      doc.text(`Gross Margin: ${margin.toFixed(1)}%`);
      doc.text(`Break‑Even Price: ${totalCost.toFixed(2)} ETB`);

      doc.moveDown(2);

      // Footer
      doc.fontSize(8).font('Helvetica').text(
        `Generated on ${new Date().toLocaleString()} by ${req.user?.username || 'System'}`,
        { align: 'center' }
      );
      doc.text('This document is system‑generated and serves as an official cost record.', { align: 'center' });

      // Finalize PDF
      doc.end();

      // Log the generation
      logger.audit('SKU_REPORT_GENERATED', req.user?.id, { skuId, period });
    } catch (err) {
      logger.error('SKU report generation failed:', err);
      next(err);
    }
  }
};

module.exports = auditPackController;