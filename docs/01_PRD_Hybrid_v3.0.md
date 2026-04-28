Here is the fully updated **Product Requirements Document (PRD) v1.5** incorporating all elite enhancements: **Budget vs. Actual Module**, **Automated Auditor's Report Generator**, and **Executive Mobile "Glance" Widget**. The document is structured for clarity, maintains consistent formatting, and is ready for copy‑paste into your documentation repository.

---

# Product Requirements Document (PRD)
## South Spring Suite v3.0 – The Business Blueprint

**Document ID:** PRD‑SS‑003‑HYBRID‑FINAL  
**Version:** 1.5  
**Status:** Approved for Gate G0 (Updated with SPC, Budget, Audit Pack, Glance)  
**Primary Audience:** Executive Leadership, Finance, Plant Management

---

## Table of Contents

1. [Executive Summary](#1-executive-summary)
2. [The Problem We Are Solving](#2-the-problem-we-are-solving)
3. [What Success Looks Like](#3-what-success-looks-like)
4. [Who Uses the System and What They Can Do](#4-who-uses-the-system-and-what-they-can-do)
5. [The Eight Core Modules (Pillars)](#5-the-eight-core-modules-pillars)
   - 5.1 [Pillar 1: Management Dashboard](#51-pillar-1-management-dashboard)
     - 5.1.1 [Automated Anomaly Detection (Statistical Process Control)](#511-automated-anomaly-detection-statistical-process-control)
     - 5.1.2 [Budget vs. Actual Variance Module](#512-budget-vs-actual-variance-module)
     - 5.1.3 [Automated Auditor's Report Generator](#513-automated-auditors-report-generator)
     - 5.1.4 [Executive Mobile "Glance" Widget](#514-executive-mobile-glance-widget)
   - 5.2 [Pillar 2: Master Data Hub](#52-pillar-2-master-data-hub)
   - 5.3 [Pillar 3: Engineering DNA (BOM)](#53-pillar-3-engineering-dna-bom)
   - 5.4 [Pillar 4: Methodology Covenant](#54-pillar-4-methodology-covenant)
   - 5.5 [Pillar 5: Cost Autopsy (SKU Card)](#55-pillar-5-cost-autopsy-sku-card)
   - 5.6 [Pillar 6: Material Shock Simulator](#56-pillar-6-material-shock-simulator)
   - 5.7 [Pillar 7: Integration Port (Peachtree)](#57-pillar-7-integration-port-peachtree)
   - 5.8 [Pillar 8: Production Optimization](#58-pillar-8-production-optimization)
6. [How Costs Are Calculated](#6-how-costs-are-calculated)
7. [Connecting to Peachtree (Chart of Accounts)](#7-connecting-to-peachtree-chart-of-accounts)
8. [Master Data – The Information We Start With](#8-master-data--the-information-we-start-with)
9. [What the System Looks Like](#9-what-the-system-looks-like)
10. [How We Manage Risk](#10-how-we-manage-risk)
11. [Project Milestones and Approvals](#11-project-milestones-and-approvals)

---

## 1. Executive Summary

The **South Spring Suite v3.0** is a business management tool built specifically for our water bottling plant. Its single purpose is to give leadership **clear, accurate, and instant answers** to three critical questions:

1. **What does it truly cost us to make each bottle size?** (2.0L, 1.2L, 0.6L, 0.35L)
2. **How much profit are we actually making on each bottle?**
3. **If raw material prices spike tomorrow, what should we do about our selling prices?**

Today, we answer these questions using a collection of disconnected Excel spreadsheets and monthly reports from Peachtree. This process is slow, prone to error, and often reveals problems weeks after they have already hurt our bottom line.

This system replaces that manual process with a **single, trusted source of truth**. It connects the **factory floor** (what actually happens on the production line) with the **finance office** (what the bank statements and invoices say) in real time.

**In plain terms, this system will:**

- Show the CEO a **live dashboard** of profit margins for every bottle size.
- Allow the CEO to **instantly simulate** a price increase in raw materials (like PET resin) and see exactly how it impacts each product's profitability.
- Automatically import expense data from Peachtree so that **every single Birr spent** is accounted for in the cost of a bottle.
- Give the Plant Manager a simple tablet interface to record daily production and immediately flag if the factory is using more plastic or glue than it should.
- **Proactively alert management when operational variances drift outside their normal, statistically expected range, enabling corrective action before financial damage occurs.**
- **Compare year‑to‑date performance against the annual budget, giving the CEO a clear "on track / off track" signal.**
- **Generate a one‑click, cryptographically signed audit pack that reduces external audit preparation from days to hours.**
- **Provide a mobile home‑screen widget showing the top three KPIs, so the CEO can check business health in under 10 seconds without opening the full app.**

---

## 2. The Problem We Are Solving

### 2.1 The Current Situation

| Problem Area | What Happens Today | Business Impact |
| :--- | :--- | :--- |
| **Costing Accuracy** | Product costs are calculated in Excel by a few key individuals. Formulas are complex and fragile. | A small mistake in a spreadsheet can go unnoticed for months, causing us to underprice products and lose profit. |
| **Speed of Information** | We see our true financial performance only **after the month ends**, when the Peachtree reports are finalized. | If raw material prices rise on the 5th, we may continue selling at old, unprofitable prices until the 30th. |
| **Connecting Shop Floor to Finance** | The storekeeper knows how many preforms were used. The accountant knows how many preforms were bought. These two numbers are rarely compared in a timely manner. | We cannot tell if we are **wasting material** on the production line or simply **paying more** to our suppliers. Both problems look the same on a spreadsheet. |
| **Decision Support** | "What‑if" analysis requires hours of manual Excel work. By the time the answer is ready, the decision window has often closed. | We react to market changes instead of anticipating them. |
| **Detecting Operational Drift** | Variance from standard cost is only reviewed at month‑end. A small, gradual increase in material waste goes unnoticed for weeks. | Losses accumulate silently. By the time the problem is visible, significant profit has already eroded. |
| **Strategic Alignment** | No easy way to compare actual performance against the annual budget. | CEO cannot quickly answer "Are we on track to hit our profit targets this year?" |
| **Audit Preparation** | Compiling audit evidence (reconciliation, cost breakdowns, audit trail) takes 2‑3 days of Finance Manager time per audit. | Valuable time is diverted from strategic work; audit costs are higher. |
| **Mobile Visibility** | CEO must open a laptop or log into a browser on a phone to check key metrics. | Creates friction; reduces frequency of business health checks. |

### 2.2 The Cost of Inaction

Continuing with the current process will result in:

- **Lost Profit:** Selling bottles at prices that do not reflect true costs.
- **Hidden Waste:** Material losses on the factory floor that are never investigated because they are buried in aggregate accounting numbers.
- **Management Frustration:** Leaders spending time reconciling conflicting reports instead of growing the business.
- **Delayed Response to Problems:** Operational issues are only identified after month‑end, missing the opportunity for immediate corrective action.
- **Missed Budget Targets:** Lack of real‑time budget visibility leads to end‑of‑year surprises.
- **Audit Inefficiency:** Excessive manual effort for audit preparation increases costs and audit duration.

---

## 3. What Success Looks Like

We will measure the success of this project using clear, verifiable targets.

| Success Measure | Target | How We Will Verify It |
| :--- | :--- | :--- |
| **Cost Accuracy** | The system's calculated cost for any bottle must be within **0.5%** of a manual audit done by the Finance Manager. | Compare system output to a trusted Excel baseline. (Gate G1) |
| **Complete Expense Tracking** | **100%** of operating expenses from Peachtree must be assigned to a specific product cost category. No "miscellaneous" or "unexplained" expenses left over. | Finance Manager reviews a reconciliation report. (Gate G2) |
| **Simulation Speed** | When the CEO adjusts a material price slider, all margin calculations must update in **less than 5 seconds**. (Target: <200 milliseconds) | Tested during CEO demonstration. (Gate G3) |
| **User Adoption** | CEO, Finance Manager, and Plant Lead all complete training and sign off that they can use the system independently. | Signed training checklists. (Gate G4) |
| **Proactive Anomaly Detection** | The system automatically flags statistically significant variance spikes (z‑score >2.0) within one business day of month‑end close. | Review of SPC anomaly log during UAT. |
| **Audit Pack Generation** | A complete audit pack PDF can be generated in **under 2 minutes** for any closed period. | Timed test during UAT. |
| **Mobile Glance Load Time** | The mobile glance widget loads and displays KPIs in **under 3 seconds** on a standard 4G connection. | Lighthouse mobile audit. |

---

## 4. Who Uses the System and What They Can Do

The system is designed for four specific roles. Each role has a different level of access and responsibility.

| Role | Primary Responsibility | What They Can Do in the System |
| :--- | :--- | :--- |
| **Chief Executive Officer (CEO)** | Oversee overall profitability and make strategic pricing decisions. | View all dashboards, run "what‑if" simulations, acknowledge SPC alerts, view budget variance, generate audit packs, and **approve final price changes**. |
| **Finance Manager** | Ensure cost data is accurate and complete. | Upload Peachtree files, map expenses to products, review audit trails, acknowledge SPC alerts, input annual budget targets, generate audit packs. **Cannot change production recipes.** |
| **Plant Lead** | Manage factory efficiency and material usage. | View and update the Bill of Materials (recipes), enter daily production counts and material usage, view SPC alerts related to Usage Variance. **Cannot see or change selling prices.** |
| **System Auditor** | Verify data integrity. | View all historical changes in a read‑only log, including SPC anomaly acknowledgments and audit pack generation history. Cannot make any changes. |

**Accountability:** Every change made by any user is recorded permanently in an **Audit Log**. This log shows *who* changed *what*, *when*, and the *old value* versus the *new value*. This ensures complete transparency.

---

## 5. The Eight Core Modules (Pillars)

The system is built around eight functional areas, which we call **Pillars**. This modular design makes the system easier to understand, build, and maintain.

### 5.1 Pillar 1: Management Dashboard

The CEO's home screen. Shows real‑time profit margins for all four bottle sizes with color‑coded health indicators (Green = Healthy, Amber = Caution, Red = Critical). It also includes:

- **KPI Pulse Cards:** At‑a‑glance margin and unit cost for each SKU.
- **Forensic Ledger:** Sortable, exportable table of all cost allocations.
- **Variance Executive Card:** Dual‑variance analysis separating Usage from Price.
- **Anomaly Alert Widget:** Highlights statistically significant variance spikes requiring attention.
- **Budget Variance Card:** Displays year‑to‑date performance against annual budget.
- **Audit Pack Generator Button:** One‑click generation of a signed audit pack PDF.
- **Crisis Mode Toggle:** Reorders the dashboard to prioritize emergency information.

#### 5.1.1 Automated Anomaly Detection (Statistical Process Control)

**Objective:** Proactively identify statistically significant deviations in Usage Variance and Price Variance before they result in material financial losses. The system employs control chart methodology (SPC) to establish baseline performance and alert management to process drift.

**Core Capabilities:**
- **Control Limit Calculation:** Rolling 6‑month mean and standard deviation for each SKU's Usage and Price Variance.
- **Anomaly Classification:** 
  - Warning: >1.5 standard deviations from mean.
  - Alert: >2.0 standard deviations from mean.
  - Critical: >3.0 standard deviations from mean.
- **Proactive Alerting:** Unacknowledged anomalies appear as a priority widget on the CEO and Finance Manager dashboards.
- **Audit Trail:** All detected anomalies are logged immutably with an acknowledgment workflow.

**Business Value:** Shifts variance management from reactive (month‑end review) to predictive (early warning), enabling corrective action before margin erosion accumulates.

#### 5.1.2 Budget vs. Actual Variance Module

**Objective:** Enable comparison of year‑to‑date (YTD) actual costs and volumes against the Annual Operating Plan (AOP) budget. Provides a clear "on track / off track" signal for executive review.

**Core Capabilities:**
- Finance Manager inputs annual budget targets per SKU for each cost pool (DM, DL, FO, SD, ADMIN) and production volume.
- Dashboard widget displays YTD budget variance with favorable/unfavorable indicators.
- Drill‑down reveals detailed variance by cost pool.
- Budget targets are stored in a dedicated table and versioned by fiscal year.

**Business Value:** Closes the strategic planning loop. CEO can instantly assess whether the plant is meeting annual profit commitments.

#### 5.1.3 Automated Auditor's Report Generator

**Objective:** Provide a one‑click, cryptographically signed "Audit Pack" that compiles all necessary evidence for external auditors into a single PDF document.

**Core Capabilities:**
- Generates a signed PDF containing:
  - Period‑end reconciliation statement (Total GL Spend = Total Allocated Cost).
  - Purity check results for all overhead pools.
  - SKU‑level unit cost breakdown.
  - Immutable audit trail excerpt.
  - Signature blocks for Finance Manager, Lead Architect, and CEO.
- Computes SHA‑256 hash of the generated PDF for tamper evidence.
- Logs all generations for traceability.

**Business Value:** Reduces external audit time from days to hours. Demonstrates world‑class internal controls to stakeholders and regulatory bodies.

#### 5.1.4 Executive Mobile "Glance" Widget

**Objective:** Provide a PWA‑based home screen widget that displays the top three KPIs (Portfolio Margin, Biggest Mover, Crisis Alert) without requiring full app login.

**Core Capabilities:**
- "Add to Home Screen" installs the South Spring Suite as a standalone PWA.
- The `start_url` points to `/glance`, a lightweight KPI dashboard.
- Periodic background sync (where supported) refreshes data and can trigger push notifications for critical anomalies.
- Full dashboard accessible via a single tap.

**Business Value:** True "10‑second health check" for the CEO, keeping the executive connected to business performance even while mobile.

### 5.2 Pillar 2: Master Data Hub

The central library of all costs: raw material prices, labor rates, electricity costs, etc. This is the "single source of truth" for any number used in a calculation.

### 5.3 Pillar 3: Engineering DNA (BOM)

The exact recipe for each bottle. How many grams of plastic, how many caps, how much glue, and how much water. It also includes the acceptable waste percentage (e.g., 2% of preforms are lost during blowing).

### 5.4 Pillar 4: Methodology Covenant

The rulebook for how overhead costs (like rent and electricity) are spread across the different bottle sizes. This ensures we calculate costs consistently every month.

### 5.5 Pillar 5: Cost Autopsy (SKU Card)

A detailed, line‑by‑line breakdown of the total cost of a single bottle. It separates Material, Labor, and Overhead so management can see exactly where the money goes.

### 5.6 Pillar 6: Material Shock Simulator

A "slider" tool that lets the CEO instantly see what happens to profit margins if the price of raw materials (like PET resin) goes up by 10%, 25%, or more.

### 5.7 Pillar 7: Integration Port (Peachtree)

The bridge that automatically reads the monthly expense file from Peachtree and assigns every expense to the correct product.

### 5.8 Pillar 8: Production Optimization

An advanced planning tool that tells the Plant Lead the most profitable sequence and batch size for production runs, balancing the cost of changing molds against the cost of holding inventory.

---

## 6. How Costs Are Calculated

The system calculates the **Total Landed Cost** of a bottle by adding up five distinct components. This is the core "math" of the system and is locked in and audited.

| Cost Component | Description | Example (Simplified) |
| :--- | :--- | :--- |
| **1. Direct Materials** | The physical items that become part of the bottle: preform, cap, label, shrink film, glue, water. | Preform (2.8 ETB) + Cap (0.45 ETB) + Label (0.25 ETB)... |
| **2. Direct Labour** | The wages of the machine operators, allocated based on how long the machine runs to make that specific bottle size. | Slower machines (2.0L) absorb more labor cost per bottle than faster machines (0.35L). |
| **3. Factory Overhead** | Electricity, machine maintenance, factory rent, depreciation. Allocated based on **machine run time**. | If the factory is idle, the cost per bottle *increases* because the fixed costs are spread over fewer units. The system alerts management to this. |
| **4. Selling & Distribution** | Freight, truck fuel, sales commissions. Allocated based on customer type (wholesale vs. retail delivery). | A bottle delivered to a small retail shop absorbs more distribution cost than a full pallet sold to a wholesaler. |
| **5. Administrative Overhead** | Office salaries, office rent, IT, professional fees. | Allocated evenly across all production volume. |

**Important Note on Precision:** The system performs all internal math to **6 decimal places** to prevent rounding errors from accumulating over millions of bottles. The screen displays a clean **2 decimal places** for readability.

---

## 7. Connecting to Peachtree (Chart of Accounts)

The system must know how to read the company's Peachtree General Ledger. This section maps specific Peachtree account numbers to the cost categories above.

| Peachtree Account Number | Account Name | Where It Goes in Our System |
| :--- | :--- | :--- |
| **5110** | Raw Materials Consumed | Direct Materials |
| **5210‑5230** | Production Wages, Overtime, Pension | Direct Labour |
| **5310‑5370** | Utilities, Repairs, Depreciation, QC | Factory Overhead |
| **6110‑6150** | Freight, Vehicle Expenses, Advertising | Selling & Distribution |
| **6210‑6290** | Admin Salaries, Rent, Insurance | Administrative Overhead |
| **6260** | Bank Charges & Interest | **EXCLUDED** (This is a financing cost, not a product cost) |
| **6310** | Donations & Penalties | **EXCLUDED** (Non‑operating expense) |

**The Suspense Account Rule:** If the system encounters a Peachtree account number it doesn't recognize, it places that expense in a **"Suspense Pool."** The Finance Manager is alerted and must manually assign it to a category. This guarantees that **no expense is ever ignored**.

---

## 8. Master Data – The Information We Start With

The system needs to be "seeded" with initial values based on current operations. The following table shows the key assumptions we will use to start the system. These will be updated with real data during testing.

| Data Point | Value | Notes |
| :--- | :--- | :--- |
| **2.0L Preform Weight** | 40 grams | Industry standard |
| **1.2L Preform Weight** | 28 grams | Industry standard |
| **0.6L Preform Weight** | 18 grams | Industry standard |
| **0.35L Preform Weight** | 14 grams | Industry standard |
| **Preform Waste Factor** | 2.0% | Assumes 2% loss during blow‑molding |
| **Machine Speed (2.0L)** | 9,500 bottles per hour | |
| **Machine Speed (1.2L)** | 13,500 bottles per hour | |
| **Machine Speed (0.6L)** | 16,000 bottles per hour | |
| **Machine Speed (0.35L)** | 16,000 bottles per hour | |
| **Changeover Time** | 60 minutes | Current observed time to switch between bottle sizes |
| **Sales Channel Mix** | 80% Wholesale / 10% Retail / 10% Institutional | Used to allocate distribution costs |
| **Staff Headcount** | 126 Factory / 80 Office | Used to allocate labor and admin costs |

---

## 9. What the System Looks Like

The interface is designed to be clean, modern, and easy to read in both a bright office and a dim factory floor.

- **Colors:** Deep navy blue background with "frosted glass" panels. Profit margins use **Emerald Green** (healthy), **Amber** (caution), and **Red** (critical).
- **Desktop View:** A wide dashboard showing all four products side‑by‑side, with a large slider for simulations, a dedicated SPC anomaly widget, a budget variance card, and a detailed forensic data table below.
- **Mobile View (Tablet):** The data table converts into easy‑to‑read "cards" that can be swiped through. A bottom menu bar makes navigation easy with one hand.
- **Mobile Glance Widget:** When added to the home screen, a simplified view shows only the three most critical KPIs, updating in the background.

---

## 10. How We Manage Risk

We have identified the main risks to the project and have plans to address them.

| Risk | Mitigation Plan |
| :--- | :--- |
| **Peachtree export file format changes** | We have dedicated 3 weeks in the schedule to build a flexible "fuzzy matching" reader. If that fails, we have a backup manual entry screen. |
| **Key staff unavailable for approvals** | Deputy staff are trained and authorized to sign off remotely via email. |
| **Server hardware delayed** | We will use a high‑performance laptop as a temporary server for testing. |
| **Inaccurate initial data** | The User Acceptance Testing (UAT) phase is specifically designed to compare system output against actual historical invoices and correct any discrepancies. |
| **False positives from SPC anomaly detection** | Anomalies are classified by severity; only Alert and Critical trigger prominent dashboard notifications. All anomalies must be acknowledged, creating an audit trail to prevent alert fatigue. |
| **Inaccurate budget targets** | Budgets are reviewed and approved by Finance Manager and CEO before lock. Historical actuals are displayed during budget entry for reference. |
| **Audit pack PDF accumulation** | A retention policy deletes PDFs older than 90 days. Logs remain in database. |
| **Periodic background sync not supported on some devices** | One‑shot sync is registered as a fallback. Manual refresh is always available. |

---

## 11. Project Milestones and Approvals

The project follows a strict 22‑week schedule with four formal approval "Gates." No work proceeds to the next phase without signatures.

| Gate | Week | What Must Be Proven | Who Must Sign |
| :--- | :--- | :--- | :--- |
| **G0** | 4 | This document is complete and approved. | CEO, Finance Manager, Lead Architect |
| **G1** | 10 | The cost calculation engine matches the Excel audit within 0.5%. | Finance Manager |
| **G2** | 13 | 100% of Peachtree expenses are successfully mapped to products. | Finance Manager |
| **G3** | 16 | The CEO and Plant Lead confirm the system is fast and easy to use. | CEO, QA Lead |
| **G4** | 20 | Live data testing shows less than 1% variance from audited results; all staff trained. | CEO, Finance, Plant Lead |

---

## 12. Approval Signatures

By signing below, we acknowledge that this document accurately defines the business requirements for the South Spring Suite v3.0 and authorize the technical team to begin building the system.

| Role | Name | Signature | Date |
| :--- | :--- | :--- | :--- |
| **CEO** | | | |
| **Finance Manager** | | | |
| **Lead Architect** | | | |

---

**End of PRD v1.5**