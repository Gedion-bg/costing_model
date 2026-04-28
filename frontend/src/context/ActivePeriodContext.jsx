import React, { createContext, useContext, useState, useCallback } from 'react';

const ActivePeriodContext = createContext();

// -----------------------------------------------------------------------------
// Hardened period normaliser – only accepts numeric YYYY-MM or YYYY-MM-DD
// -----------------------------------------------------------------------------
const normalisePeriod = (value) => {
  if (!value) return '';

  const input = String(value).trim();

  // ----- Already perfect -----
  if (/^\d{4}-\d{2}-\d{2}$/.test(input)) {
    return input.slice(0, 7) + '-01'; // YYYY-MM-DD → YYYY-MM-01
  }

  // ----- Partial: YYYY-MM -----
  if (/^\d{4}-\d{2}$/.test(input)) {
    return input + '-01';
  }

  // ----- If it looks like a number, try to build a safe date -----
  if (/^\d+$/.test(input)) {
    // Could be a year only, e.g. "2026"
    const year = parseInt(input, 10);
    if (year >= 2000 && year <= 2100) {
      return `${year}-01-01`;   // treat as January of that year
    }
  }

  // ----- If it looks like a common date format (YYYY/MM, etc.) try to parse -----
  const parsed = Date.parse(input);
  if (!isNaN(parsed)) {
    const d = new Date(parsed);
    const year = d.getFullYear();
    if (year >= 2000 && year <= 2100) {
      const month = String(d.getMonth() + 1).padStart(2, '0');
      return `${year}-${month}-01`;
    }
  }

  // ----- Fallback: current month -----
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
};

export function ActivePeriodProvider({ children }) {
  const now = new Date();
  const defaultPeriod = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
  const [activePeriod, setActivePeriod] = useState(defaultPeriod);

  const changePeriod = useCallback((newPeriod) => {
    const normalised = normalisePeriod(newPeriod);
    setActivePeriod(normalised);
  }, []);

  return (
    <ActivePeriodContext.Provider value={{ activePeriod, changePeriod }}>
      {children}
    </ActivePeriodContext.Provider>
  );
}

export const useActivePeriod = () => useContext(ActivePeriodContext);