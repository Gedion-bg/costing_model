
# User Acceptance Test Plan
## South Spring Suite v3.0 – Gate G4 Validation

**Document ID:** UAT‑PLAN‑001  
**Version:** 1.0  
**Status:** Final – Ready for Gate G4 Execution  
**Primary Audience:** Finance Manager, CEO, Plant Lead, QA Lead

---

## Table of Contents

1. [Introduction](#1-introduction)
2. [UAT Objectives and Success Criteria](#2-uat-objectives-and-success-criteria)
3. [Prerequisites – Before Testing Begins](#3-prerequisites--before-testing-begins)
4. [Test Environment and Test Data](#4-test-environment-and-test-data)
5. [Test Scenario 1: Finance Manager – Monthly Close Process](#5-test-scenario-1-finance-manager--monthly-close-process)
6. [Test Scenario 2: Finance Manager – Variance Analysis & Purity Check](#6-test-scenario-2-finance-manager--variance-analysis--purity-check)
7. [Test Scenario 3: CEO – Dashboard & Material Shock Simulation](#7-test-scenario-3-ceo--dashboard--material-shock-simulation)
8. [Test Scenario 4: CEO – Target Pricing & Commit Workflow](#8-test-scenario-4-ceo--target-pricing--commit-workflow)
9. [Test Scenario 5: Plant Lead – Mobile Dashboard & Production Data Entry](#9-test-scenario-5-plant-lead--mobile-dashboard--production-data-entry)
10. [Test Scenario 6: Plant Lead – Production Wheel Review (Pillar 8)](#10-test-scenario-6-plant-lead--production-wheel-review-pillar-8)
11. [UAT Summary and Sign‑Off](#11-uat-summary-and-sign-off)

---

## 1. Introduction

This document defines the **User Acceptance Testing (UAT)** process for the South Spring Suite v3.0. UAT is the final validation step before the system is approved for full production use. During UAT, actual users—the Finance Manager, CEO, and Plant Lead—will perform real‑world tasks using **live company data**.

The purpose of UAT is to confirm that:

- The system accurately reflects the company's true financial position.
- All core business workflows function as expected.
- Users can operate the system independently and confidently.
- The system meets the success criteria defined in the Project Requirements Document (PRD).

Successful completion of UAT and sign‑off by all three stakeholders is required to pass **Gate G4** and authorize the system for production go‑live.

---

## 2. UAT Objectives and Success Criteria

| Objective | Success Criterion | Measurement Method |
| :--- | :--- | :--- |
| **Cost Accuracy** | The system's calculated unit cost for each SKU is within **1%** of the official audited margin report for the test period. | Compare system output from Forensic Ledger to the Finance Manager's Excel audit file. |
| **GL Spend Coverage** | **100%** of operating expenses from the Peachtree test file are successfully mapped to cost pools. Suspense pool contains **less than 1%** of total spend. | Reconciliation Summary widget shows 100% mapped. |
| **Purity** | Actual vs. Theoretical variance for all overhead pools is **less than 1%** . | Purity Widget shows all pools as "PURE." |
| **Dashboard Usability** | CEO can independently interpret the KPI cards, run a simulation, and commit a price change. | Observed during testing; CEO confirms. |
| **Mobile Usability** | Plant Lead can independently navigate the mobile interface and enter a production log. | Observed during testing; Plant Lead confirms. |
| **Performance** | Dashboard loads in under 1.5 seconds; simulation response is under 200ms. | Measured by QA using Lighthouse and load testing tools (pre‑UAT). |

---

## 3. Prerequisites – Before Testing Begins

The following items must be completed **before** the formal UAT sessions begin:

| # | Prerequisite | Responsible | Verified? |
| :--- | :--- | :--- | :--- |
| 1 | The system is fully deployed on the staging/production server. | Plant IT / Lead Architect | ☐ |
| 2 | The database contains **at least 3 months** of historical data (either real Peachtree imports or high‑quality synthetic data). | Finance Manager | ☐ |
| 3 | All suspense accounts for the test period have been manually mapped. | Finance Manager | ☐ |
| 4 | The Gate G2 pre‑check script has been run and shows `✅ PASS`. | Finance Manager | ☐ |
| 5 | The current Material Registry contains accurate standard costs for all components. | Finance Manager | ☐ |
| 6 | User accounts for CEO, Finance, and Plant Lead are active and passwords are known. | Lead Architect | ☐ |
| 7 | A tablet or mobile device is available for Plant Lead testing. | Plant IT | ☐ |

---

## 4. Test Environment and Test Data

| Item | Value |
| :--- | :--- |
| **Test Period** | March 2026 (or most recent fully closed month) |
| **Data Source** | Actual Peachtree General Ledger export for the test period |
| **Audit Baseline** | Finance Manager's official Excel margin report for the test period |
| **Server URL** | `https://southspring.local` (or staging server IP) |

---

## 5. Test Scenario 1: Finance Manager – Monthly Close Process

**Objective:** Verify that the Finance Manager can complete a full month‑end close using the system.

| Step | Action | Expected Result | Pass / Fail |
| :--- | :--- | :--- | :--- |
| 1.1 | Log in as `finance` user. | Dashboard loads successfully. | ☐ |
| 1.2 | Navigate to **Pillar 7 → Integration Port**. | Reconciliation page appears with Upload, Suspense Pool, and Summary widgets. | ☐ |
| 1.3 | Upload the Peachtree GL file for **March 2026**. | File processes successfully. Success message shows number of rows imported. | ☐ |
| 1.4 | Navigate to **Suspense Pool** tab. | Any unmapped accounts are listed. (Ideally, this list should be empty or very small.) | ☐ |
| 1.5 | For any suspense item, use the dropdown to map it to the correct cost pool. | Item disappears from suspense list. | ☐ |
| 1.6 | Return to **Summary** tab. | Mapped spend shows **100%**. Suspense spend shows **<1%** . | ☐ |
| 1.7 | Navigate to **Purity** tab (or widget). | All cost pools (DL, FO, SD, ADMIN) show status **PURE** with variance <1%. | ☐ |

**Sign‑Off – Finance Manager:** _______________ **Date:** _______________

---

## 6. Test Scenario 2: Finance Manager – Variance Analysis & Purity Check

**Objective:** Verify that the Finance Manager can interpret the dual‑variance report and confirm data integrity.

| Step | Action | Expected Result | Pass / Fail |
| :--- | :--- | :--- | :--- |
| 2.1 | From the dashboard, locate the **Variance Executive Card**. | Card displays total Usage Variance, total Price Variance, and Net Variance for the period. | ☐ |
| 2.2 | Expand the card to view SKU‑level breakdown. | Each SKU shows separate Usage and Price variance amounts. | ☐ |
| 2.3 | Compare the **total allocated cost** shown in the system to the **total operating expenses** in the Peachtree file. | The two numbers match within 0.1%. | ☐ |
| 2.4 | Export the **Forensic Ledger** to Excel. | CSV file downloads and can be opened in Excel. | ☐ |
| 2.5 | Run the Gate G2 pre‑check script from the terminal: `node scripts/checkGateG2.js 2026-03-01` | Script outputs `✅ PASS` with details. | ☐ |

**Sign‑Off – Finance Manager:** _______________ **Date:** _______________

---

## 7. Test Scenario 3: CEO – Dashboard & Material Shock Simulation

**Objective:** Verify that the CEO can quickly assess portfolio health and run a "what‑if" simulation.

| Step | Action | Expected Result | Pass / Fail |
| :--- | :--- | :--- | :--- |
| 3.1 | Log in as `ceo` user. | Dashboard loads with KPI pulses for all four SKUs. | ☐ |
| 3.2 | Observe the color of each KPI pulse. | Colors correspond to margin health (Green >18%, Amber 12‑18%, Red <12%). | ☐ |
| 3.3 | Click on the **2.0L** KPI card. | Detailed Cost Autopsy appears, showing breakdown by DM, DL, FO, SD, Admin. | ☐ |
| 3.4 | Locate the **Volatility Slider**. Move it to **+25%**. | All KPI cards update instantly with new margins. Some cards may change color. | ☐ |
| 3.5 | Click the **"Scenarios"** dropdown and select **"Base Case"** . | Margins return to original values. | ☐ |
| 3.6 | Locate the **AI Executive Summary** card. | Card displays a plain‑English summary of current margin status. | ☐ |

**Sign‑Off – CEO:** _______________ **Date:** _______________

---

## 8. Test Scenario 4: CEO – Target Pricing & Commit Workflow

**Objective:** Verify that the CEO can calculate required selling prices and commit changes with proper authorization.

| Step | Action | Expected Result | Pass / Fail |
| :--- | :--- | :--- | :--- |
| 4.1 | Navigate to **Pricing Simulator** (or click "Simulate" on a KPI card). | Pricing simulator screen appears. | ☐ |
| 4.2 | Select **2.0L** and enter a **target margin of 25%** . | System calculates and displays the required target price. | ☐ |
| 4.3 | Click **"View Floor Price"** . | System displays the break‑even price (unit cost). | ☐ |
| 4.4 | Click **"Commit Pricing"** . | Confirmation dialog appears. | ☐ |
| 4.5 | Confirm the action. | Success message: "Cost allocation committed successfully." | ☐ |
| 4.6 | Navigate to **Settings → Audit Trail**. | A new entry appears showing the price commit action with the CEO's username. | ☐ |
| 4.7 | (Optional) Attempt to commit a price change while logged in as `plant` user. | Action is blocked with "Insufficient permissions" message. | ☐ |

**Sign‑Off – CEO:** _______________ **Date:** _______________

---

## 9. Test Scenario 5: Plant Lead – Mobile Dashboard & Production Data Entry

**Objective:** Verify that the Plant Lead can use the mobile interface on a tablet to enter daily production data.

| Step | Action | Expected Result | Pass / Fail |
| :--- | :--- | :--- | :--- |
| 5.1 | On a tablet, open the browser and navigate to the South Spring Suite URL. | Mobile‑optimized dashboard loads with SKU cards (not a table). | ☐ |
| 5.2 | Log in as `plant` user. | Bottom dock navigation is visible with Dashboard, Plant, Simulate, Profile icons. | ☐ |
| 5.3 | Tap the **"Plant"** icon in the bottom dock. | Plant Operations page appears with large input fields for machine minutes and production logs. | ☐ |
| 5.4 | Enter a test production log: <br> • Date: Today<br> • SKU: 2.0L<br> • Bottles Produced: 10,000<br> • Preforms Issued: 10,350<br> • Film Issued: 60 kg<br> • Caps Issued: 10,100 | All fields accept input easily. | ☐ |
| 5.5 | Tap **"Save Production Log"** . | Success message appears. "Last saved" timestamp updates. | ☐ |
| 5.6 | Turn off Wi‑Fi on the tablet (Airplane mode). Enter another test log and tap Save. | Data is saved locally. A "Pending Sync" indicator appears. | ☐ |
| 5.7 | Turn Wi‑Fi back on. | The pending data automatically syncs to the server. Indicator disappears. | ☐ |

**Sign‑Off – Plant Lead:** _______________ **Date:** _______________

---

## 10. Test Scenario 6: Plant Lead – Production Wheel Review (Pillar 8)

**Objective:** Verify that the Plant Lead can review and approve the optimized weekly production plan.

| Step | Action | Expected Result | Pass / Fail |
| :--- | :--- | :--- | :--- |
| 6.1 | From the Plant Operations page, tap **"Production Wheel"** (or navigate to the OR Planning page). | A Gantt‑style chart appears showing the recommended production sequence for the week. | ☐ |
| 6.2 | Review the suggested sequence and batch sizes. | Sequence order and batch sizes are clearly displayed. Total changeover time is shown. | ☐ |
| 6.3 | Tap **"Approve Plan"** . | Plan status changes to "APPROVED." Confirmation message appears. | ☐ |
| 6.4 | Navigate to **Material Requisitions**. | A list of pending purchase requisitions appears, corresponding to the approved plan. | ☐ |

**Sign‑Off – Plant Lead:** _______________ **Date:** _______________

---

## 11. UAT Summary and Sign‑Off

### 11.1 Variance Summary (Portfolio‑Wide)

| SKU | Audit Unit Cost | System Unit Cost | Variance % | Pass (<1%) |
| :--- | :--- | :--- | :--- | :--- |
| 2.0L | _________ | _________ | _________ | ☐ |
| 1.2L | _________ | _________ | _________ | ☐ |
| 0.6L | _________ | _________ | _________ | ☐ |
| 0.35L | _________ | _________ | _________ | ☐ |
| **Portfolio Weighted Average** | | | _________ | ☐ |

### 11.2 Final Gate G4 Sign‑Off

By signing below, the stakeholders confirm that:

- All UAT test scenarios have been executed successfully.
- The system meets the accuracy, usability, and performance requirements defined in the PRD.
- The South Spring Suite v3.0 is **approved for production go‑live**.

| Role | Name | Signature | Date |
| :--- | :--- | :--- | :--- |
| **CEO** | | | |
| **Finance Manager** | | | |
| **Plant Lead** | | | |
| **Lead Architect** | | | |

---

**End of UAT Test Plan v1.0**
```
