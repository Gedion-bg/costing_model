
# Role‑Specific Training Checklists
## South Spring Suite v3.0 – User Readiness & Sign‑Off

**Document ID:** TRN‑CHK‑001  
**Version:** 1.0  
**Status:** Final – Ready for Gate G4 Training Sessions  
**Primary Audience:** CEO, Finance Manager, Plant Lead, System Auditor, Lead Architect (Trainer)

---

## Table of Contents

1. [Introduction](#1-introduction)
2. [CEO Training – Strategic Command Center](#2-ceo-training--strategic-command-center)
3. [Finance Manager Training – Financial Sovereignty](#3-finance-manager-training--financial-sovereignty)
4. [Plant Lead Training – Factory Floor Operations](#4-plant-lead-training--factory-floor-operations)
5. [System Auditor Training – Forensic Oversight](#5-system-auditor-training--forensic-oversight)
6. [Master Training Sign‑Off Sheet](#6-master-training-sign-off-sheet)

---

## 1. Introduction

This document provides structured training agendas for each user role in the South Spring Suite. Training is a mandatory prerequisite for **Gate G4 sign‑off**. Each session is designed to be hands‑on, using the actual system with real or realistic data.

**Training Philosophy:**
- **Learn by Doing:** Every session includes guided exercises on the live system.
- **Role‑Specific:** Users only learn what they need to perform their job; no unnecessary information.
- **Quick Reference:** Each role receives a one‑page "cheat sheet" for daily tasks.

**Upon completion of training, each user must sign their individual sign‑off sheet to confirm readiness.**

---

## 2. CEO Training – Strategic Command Center

**Duration:** 45 minutes  
**Trainer:** Lead Architect  
**Location:** Boardroom or CEO Office  
**Device:** Desktop computer with large monitor

### 2.1 Learning Objectives

By the end of this session, the CEO will be able to:

- Log in securely and navigate the main dashboard.
- Interpret the KPI Pulse cards and their color‑coded margin health indicators.
- Drill down into a SKU to view the Cost Autopsy (forensic breakdown).
- Use the Volatility Slider to simulate PET resin price shocks.
- Use predefined scenario presets (Base, Moderate, Severe).
- Calculate target selling prices based on desired margins.
- Commit a pricing decision and understand its impact on the Master Data Hub.
- Activate Crisis Mode for emergency visibility.
- Locate the AI Executive Summary for a daily brief.

### 2.2 Training Agenda

| Time | Topic | Activity |
| :--- | :--- | :--- |
| 0:00 | **Login & Dashboard Tour** | CEO logs in. Trainer explains KPI cards, color codes, and top‑level metrics. |
| 0:10 | **Forensic Cost Autopsy** | CEO clicks on the 2.0L card. Trainer explains DM, DL, FO, SD, Admin breakdown. |
| 0:20 | **Material Shock Simulation** | CEO moves Volatility Slider to +25%. Observes real‑time margin changes. Uses scenario dropdown. |
| 0:30 | **Pricing Simulator** | CEO navigates to Pricing Simulator, enters 25% target margin for 2.0L, views recommended price. |
| 0:35 | **Commit Workflow** | CEO commits a test price change. Trainer shows the resulting audit trail entry. |
| 0:40 | **Crisis Mode & AI Summary** | CEO toggles Crisis Mode; observes reordered dashboard. Reviews AI Executive Summary card. |
| 0:45 | **Q&A** | Open discussion. |

### 2.3 CEO Quick Reference Card

| Task | How To |
| :--- | :--- |
| **Log in** | Go to `https://southspring.local`, enter username and password. |
| **See portfolio health** | Dashboard home – observe KPI pulse colors. |
| **Simulate resin price change** | Use the **Volatility Slider** or **Scenarios** dropdown. |
| **Find break‑even price** | Click **Pricing Simulator** → **Floor Price**. |
| **Set new target price** | Pricing Simulator → Enter margin → View target price → **Commit**. |
| **Emergency view** | Toggle **Crisis Mode** switch in header. |
| **Log out** | Click profile icon → **Logout**. Always log out on shared devices. |

### 2.4 CEO Training Sign‑Off

I confirm that I have completed the CEO training session, understand how to use the South Spring Suite dashboard and simulator, and can operate the system independently.

**CEO Name:** _______________  
**Signature:** _______________  
**Date:** _______________

---

## 3. Finance Manager Training – Financial Sovereignty

**Duration:** 90 minutes  
**Trainer:** Lead Architect  
**Location:** Finance Office  
**Device:** Desktop computer

### 3.1 Learning Objectives

By the end of this session, the Finance Manager will be able to:

- Upload a monthly Peachtree GL export file.
- Map unmapped accounts using the Suspense Pool interface.
- Interpret the Reconciliation Summary and Purity Widget.
- Run the Gate G2 pre‑check script from the terminal.
- Export the Forensic Ledger and Audit Trail for external reporting.
- Execute the complete monthly financial close procedure.

### 3.2 Training Agenda

| Time | Topic | Activity |
| :--- | :--- | :--- |
| 0:00 | **Pillar 7 Overview** | Trainer explains the data flow from Peachtree to cost pools. |
| 0:10 | **File Upload** | Finance Manager uploads a sample March 2026 file. Reviews staging results. |
| 0:25 | **Suspense Pool Mapping** | Finance Manager manually maps 2–3 test accounts. Uses auto‑suggest dropdown. |
| 0:45 | **Reconciliation Summary** | Finance Manager interprets Mapped %, Suspense %, and Purity status. |
| 0:55 | **Purity Breach Alerts** | Trainer explains the >1% variance warning and how to investigate. |
| 1:05 | **Running Pre‑Check Script** | Finance Manager opens terminal, runs `node scripts/checkGateG2.js 2026-03-01`. Verifies PASS. |
| 1:15 | **Forensic Exports** | Finance Manager exports Audit Log and Cost Allocations to CSV. |
| 1:25 | **Monthly Close Procedure** | Trainer walks through the step‑by‑step monthly workflow. |
| 1:30 | **Q&A** | Open discussion. |

### 3.3 Finance Manager Quick Reference Card

| Task | How To |
| :--- | :--- |
| **Upload monthly Peachtree file** | Pillar 7 → Upload → Select file and period (YYYY‑MM‑01). |
| **Map suspense account** | Suspense Pool tab → Dropdown → Select cost pool (DM, DL, FO, SD, ADMIN). |
| **Check reconciliation** | Summary widget shows % Mapped and % Suspense. |
| **Check purity** | Purity widget – all pools should be PURE. |
| **Run Gate G2 check** | Terminal: `node scripts/checkGateG2.js YYYY-MM-01` |
| **Export audit log** | Settings → Audit Trail → Export CSV. |
| **Monthly close complete** | Verify 100% mapped, all pools PURE. Notify CEO. |

### 3.4 Monthly Close Procedure – Step‑by‑Step

1. Export **GL Trial Balance** from Peachtree (CSV or Excel format).
2. Log in to South Spring Suite → **Pillar 7**.
3. Upload file for the closed period (e.g., `2026-03-01`).
4. Review **Suspense Pool**. Map any new or unmatched accounts.
5. Verify **Reconciliation Summary** shows **100% Mapped** and **<1% Suspense**.
6. Check **Purity Widget** – all cost pools should show **PURE**.
7. Open terminal and run: `node scripts/checkGateG2.js YYYY-MM-01`
8. Confirm output shows `✅ PASS`.
9. Notify CEO that the period is closed and margins are audit‑ready.

### 3.5 Finance Manager Training Sign‑Off

I confirm that I have completed the Finance Manager training session, understand the monthly close procedure, and can operate the system independently.

**Finance Manager Name:** _______________  
**Signature:** _______________  
**Date:** _______________

---

## 4. Plant Lead Training – Factory Floor Operations

**Duration:** 30 minutes  
**Trainer:** Lead Architect  
**Location:** Factory Floor (using Tablet)  
**Device:** Tablet (iPad or Android) with mobile browser

### 4.1 Learning Objectives

By the end of this session, the Plant Lead will be able to:

- Navigate the mobile dashboard using the bottom dock.
- Enter daily machine minutes and production logs.
- Review and approve the weekly Production Wheel (Pillar 8).
- View pending material requisitions.
- Use the system offline when Wi‑Fi is unavailable.

### 4.2 Training Agenda

| Time | Topic | Activity |
| :--- | :--- | :--- |
| 0:00 | **Mobile Login & Navigation** | Plant Lead logs in on tablet. Trainer explains bottom dock icons. |
| 0:05 | **SKU Cards View** | Plant Lead swipes through 2.0L, 1.2L, 0.6L, 0.35L cards. |
| 0:10 | **Machine Minutes & Production Log Entry** | Plant Lead taps "Plant," enters sample data for a shift, saves. |
| 0:20 | **Production Wheel Review** | Plant Lead navigates to Production Wheel, reviews sequence, taps "Approve." |
| 0:25 | **Offline Mode Demo** | Trainer disables Wi‑Fi; Plant Lead enters another log. Data saves locally. Wi‑Fi re‑enabled; sync occurs. |
| 0:30 | **Q&A** | Open discussion. |

### 4.3 Plant Lead Quick Reference Card

| Task | How To |
| :--- | :--- |
| **Log in on tablet** | Open browser, go to `https://southspring.local`, enter credentials. |
| **Enter production data** | Tap **Plant** → Fill in fields → **Save**. |
| **Review Production Wheel** | Tap **Production Wheel** → Review sequence → **Approve**. |
| **View material orders** | Tap **Requisitions** – see pending purchase orders. |
| **Work offline** | Continue entering data. App saves locally. Syncs automatically when Wi‑Fi returns. |
| **Log out** | Tap profile icon → **Logout**. |

### 4.4 Plant Lead Training Sign‑Off

I confirm that I have completed the Plant Lead training session, understand how to enter production data and review the Production Wheel, and can operate the system independently on the factory floor tablet.

**Plant Lead Name:** _______________  
**Signature:** _______________  
**Date:** _______________

---

## 5. System Auditor Training – Forensic Oversight

**Duration:** 20 minutes  
**Trainer:** Lead Architect  
**Location:** Auditor's Office or Remote  
**Device:** Desktop computer

### 5.1 Learning Objectives

By the end of this session, the System Auditor will be able to:

- Log in with read‑only auditor credentials.
- Access the immutable Audit Trail.
- Filter audit logs by date, user, or module.
- Export audit logs to CSV for external analysis.
- Interpret the JSON "old value" and "new value" fields.

### 5.2 Training Agenda

| Time | Topic | Activity |
| :--- | :--- | :--- |
| 0:00 | **Login & Access** | Auditor logs in. Trainer explains read‑only permissions. |
| 0:05 | **Audit Trail Navigation** | Auditor navigates to Settings → Audit Trail. |
| 0:10 | **Filtering & Searching** | Auditor applies filters for date range and specific user. |
| 0:15 | **Export & Interpretation** | Auditor exports CSV file. Trainer explains JSON delta columns. |
| 0:20 | **Q&A** | Open discussion. |

### 5.3 Auditor Quick Reference Card

| Task | How To |
| :--- | :--- |
| **Log in** | Use auditor credentials provided by Finance Manager. |
| **View audit trail** | Settings → Audit Trail. |
| **Filter logs** | Use filter bar: select date range, user, or module. |
| **Export to Excel** | Click **Export CSV** button. |
| **Understand a change** | Review `old_value` and `new_value` JSON columns. |

### 5.4 Auditor Training Sign‑Off

I confirm that I have completed the System Auditor training session and understand how to access and interpret the immutable audit trail.

**Auditor Name:** _______________  
**Signature:** _______________  
**Date:** _______________

---

## 6. Master Training Sign‑Off Sheet

This sheet confirms that all required users have completed their role‑specific training and are ready for Gate G4 sign‑off.

| Role | Name | Training Completed (Signature) | Date |
| :--- | :--- | :--- | :--- |
| **CEO** | | | |
| **Finance Manager** | | | |
| **Plant Lead** | | | |
| **System Auditor** | | | |

**Lead Architect / Trainer:** _______________ **Date:** _______________

---

**End of Training Checklists v1.0**
```
