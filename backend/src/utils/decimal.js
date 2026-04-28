const Decimal = require('decimal.js');

// Set precision for financial calculations
Decimal.set({ precision: 18, rounding: Decimal.ROUND_HALF_UP });

const toDecimal = (value) => {
  if (value === null || value === undefined) return new Decimal(0);
  return new Decimal(value);
};

const formatCurrency = (decimalValue) => {
  return toDecimal(decimalValue).toFixed(2);
};

module.exports = { Decimal, toDecimal, formatCurrency };