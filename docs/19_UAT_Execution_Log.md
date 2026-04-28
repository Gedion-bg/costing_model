# UAT Execution Log
## South Spring Suite v3.0 – Week 19

**Document ID:** UAT‑LOG‑001  
**Version:** 1.0  
**Test Period:** _______________ (e.g., March 2026)  
**Finance Manager:** _______________  
**Lead Architect:** _______________  
**Test Date:** _______________

---

## 1. Prerequisites Verification

| Item | Status | Notes |
| :--- | :--- | :--- |
| Peachtree GL file for test period loaded | ✅ / ❌ | |
| All suspense accounts mapped (100% coverage) | ✅ / ❌ | Suspense count: ___ |
| Gate G2 script passed | ✅ / ❌ | |
| Purity check passed (all pools <1%) | ✅ / ❌ | |
| Audit baseline (Excel margin report) available | ✅ / ❌ | File: ________ |

---

## 2. SKU‑Level Variance Comparison

*Replace placeholder values with actual audit numbers and system output.*

| SKU | Audit Unit Cost (ETB) | System Unit Cost (ETB) | Variance % | Pass (<1%) |
| :--- | :--- | :--- | :--- | :--- |
| 2.0L | _________ | _________ | _________ | ✅ / ❌ |
| 1.2L | _________ | _________ | _________ | ✅ / ❌ |
| 0.6L | _________ | _________ | _________ | ✅ / ❌ |
| 0.35L | _________ | _________ | _________ | ✅ / ❌ |

**Portfolio Weighted Average Variance:** _________ %  
**Pass (<1%)?** ✅ / ❌

---

## 3. Functional Validation Checklist

| Test | Action | Expected Result | Pass / Fail |
| :--- | :--- | :--- | :--- |
| 1 | CEO logs in and views KPI pulses | All four SKUs displayed with correct margins | ✅ / ❌ |
| 2 | CEO moves Volatility Slider to +25% | Margins update in real time; colors change appropriately | ✅ / ❌ |
| 3 | CEO views Forensic Ledger | Table shows correct period data; export works | ✅ / ❌ |
| 4 | Finance Manager uploads test Peachtree file | File processed; suspense pool populated (if any) | ✅ / ❌ |
| 5 | Finance Manager maps suspense account | Account moves to mapped; summary updates | ✅ / ❌ |
| 6 | Plant Lead logs in on mobile/tablet | Mobile dashboard loads with SKU cards | ✅ / ❌ |
| 7 | Plant Lead enters machine minutes | Data saves; confirmation appears | ✅ / ❌ |
| 8 | Plant Lead reviews Production Wheel (Pillar 8) | Wheel displayed; approve button works | ✅ / ❌ |

---

## 4. Issues & Observations

*(Document any discrepancies, their root cause, and resolution.)*

_______________________________________________________________________________
_______________________________________________________________________________
_______________________________________________________________________________

---

## 5. UAT Sign‑Off (Gate G4 Prerequisite)

By signing below, the Finance Manager confirms that the South Spring Suite v3.0 has passed User Acceptance Testing with a portfolio variance **<1%** and is ready for production go‑live.

| Role | Name | Signature | Date |
| :--- | :--- | :--- | :--- |
| **Finance Manager** | | | |
| **Lead Architect** | | | |

---

**End of UAT Execution Log v1.0**