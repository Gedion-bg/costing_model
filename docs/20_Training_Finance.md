# Finance Manager Training – Financial Sovereignty
## South Spring Suite v3.0

**Duration:** 90 minutes  
**Trainer:** Lead Architect  
**Trainee:** Finance Manager  
**Date:** _______________

---

## 1. Session Objectives

By the end of this session, the Finance Manager will be able to:

- Upload a monthly Peachtree GL export file.
- Map unmapped accounts using the Suspense Pool interface.
- Interpret the Reconciliation Summary and Purity Widget.
- Run the Gate G2 pre‑check script from the terminal.
- Export the Forensic Ledger and Audit Trail for external reporting.
- Execute the complete monthly financial close procedure.

---

## 2. Session Agenda

| Time | Topic | Activity |
| :--- | :--- | :--- |
| 0:00 | Pillar 7 Overview | Trainer explains data flow from Peachtree to cost pools. |
| 0:10 | File Upload | Finance Manager uploads a sample file. Reviews staging results. |
| 0:25 | Suspense Pool Mapping | Finance Manager manually maps test accounts. Uses auto‑suggest dropdown. |
| 0:45 | Reconciliation Summary | Finance Manager interprets Mapped %, Suspense %, and Purity status. |
| 0:55 | Purity Breach Alerts | Trainer explains the >1% variance warning and how to investigate. |
| 1:05 | Running Pre‑Check Script | Finance Manager runs `node scripts/checkGateG2.js`. Verifies PASS. |
| 1:15 | Forensic Exports | Finance Manager exports Audit Log and Cost Allocations to CSV. |
| 1:25 | Monthly Close Procedure | Trainer walks through the step‑by‑step workflow. |
| 1:30 | Q&A | Open discussion. |

---

## 3. Finance Manager Quick Reference Card

| Task | How To |
| :--- | :--- |
| **Upload monthly Peachtree file** | Pillar 7 → Upload → Select file and period (YYYY‑MM‑01). |
| **Map suspense account** | Suspense Pool tab → Dropdown → Select cost pool (DM, DL, FO, SD, ADMIN). |
| **Check reconciliation** | Summary widget shows % Mapped and % Suspense. |
| **Check purity** | Purity widget – all pools should be PURE. |
| **Run Gate G2 check** | Terminal: `node scripts/checkGateG2.js YYYY-MM-01` |
| **Export audit log** | Settings → Audit Trail → Export CSV. |
| **Monthly close complete** | Verify 100% mapped, all pools PURE. Notify CEO. |

---

## 4. Monthly Close Procedure – Step‑by‑Step

1. Export **GL Trial Balance** from Peachtree (CSV or Excel format).
2. Log in to South Spring Suite → **Pillar 7**.
3. Upload file for the closed period (e.g., `2026-03-01`).
4. Review **Suspense Pool**. Map any new or unmatched accounts.
5. Verify **Reconciliation Summary** shows **100% Mapped** and **<1% Suspense**.
6. Check **Purity Widget** – all cost pools should show **PURE**.
7. Open terminal and run: `node scripts/checkGateG2.js YYYY-MM-01`
8. Confirm output shows `✅ PASS`.
9. Notify CEO that the period is closed and margins are audit‑ready.

---

## 5. Training Sign‑Off

I confirm that I have completed the Finance Manager training session, understand the monthly close procedure, and can operate the system independently.

**Finance Manager Signature:** _______________ **Date:** _______________