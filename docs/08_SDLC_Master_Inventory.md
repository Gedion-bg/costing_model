# SDLC Master Inventory
## South Spring Suite v3.0 – Complete Project Catalog

**Document ID:** SDLC‑INV‑001  
**Version:** 1.0  
**Status:** Living Document – Updated as Project Progresses  
**Primary Audience:** All Stakeholders (Executive, Finance, Plant, IT, Developers)

---

## Table of Contents

1. [Introduction: What Is This Document?](#1-introduction-what-is-this-document)
2. [How to Use This Inventory](#2-how-to-use-this-inventory)
3. [Section A: Business Process Workflows](#3-section-a-business-process-workflows)
4. [Section B: System State Machines](#4-section-b-system-state-machines)
5. [Section C: Database Tables (Where Information Lives)](#5-section-c-database-tables-where-information-lives)
6. [Section D: API Endpoints (How Systems Talk to Each Other)](#6-section-d-api-endpoints-how-systems-talk-to-each-other)
7. [Section E: User Interface Screens and Components](#7-section-e-user-interface-screens-and-components)
8. [Section F: Testing and Validation Scripts](#8-section-f-testing-and-validation-scripts)
9. [Section G: Deployment and Operations Scripts](#9-section-g-deployment-and-operations-scripts)
10. [Section H: Governance and Planning Documents](#10-section-h-governance-and-planning-documents)
11. [Quick Reference: Who Needs to Know What](#11-quick-reference-who-needs-to-know-what)

---

## 1. Introduction: What Is This Document?

The South Spring Suite is a complex system with many moving parts—documents, database tables, screens, scripts, and workflows. This **Master Inventory** is the single, authoritative catalog of every important artifact in the project.

Think of it as the **"Table of Contents" for the entire project**. If you are a new team member, an auditor, or a manager trying to locate a specific piece of information, this document tells you exactly what exists and where to find it.

This inventory is a **living document**. It will be updated as the project moves through development, testing, and deployment.

---

## 2. How to Use This Inventory

Each entry in this inventory includes:

| Column | Description |
| :--- | :--- |
| **Name** | The official name of the artifact. |
| **What It Is / What It Does** | A plain‑English description of its purpose. |
| **Project Phase** | When in the project lifecycle this artifact is created or used (e.g., Requirements, Design, Development, Testing, Deployment). |
| **Where to Find It** | The specific document file, database table name, or script file path. |

---

## 3. Section A: Business Process Workflows

These workflows describe the step‑by‑step procedures that users will follow to complete key business tasks.

| Workflow Name | What It Is / What It Does | Project Phase | Where to Find It |
| :--- | :--- | :--- | :--- |
| **Monthly Financial Close Workflow** | The procedure the Finance Manager follows each month: upload Peachtree file, resolve suspense accounts, verify purity, and lock the period. Ensures 100% of expenses are allocated. | Requirements | `01_PRD_Hybrid_v3.0.md` Section 7.6.1 |
| **Production Planning & Optimization Workflow** | The weekly procedure for the Plant Lead: review the Pillar 8 Production Wheel, make adjustments, approve the plan, and track execution. | Requirements | `01_PRD_Hybrid_v3.0.md` Section 7.6.2 |
| **BOM Change Approval Workflow** | The process for changing a product recipe: Plant Lead proposes change → Finance Manager reviews impact → Approves or Rejects → Audit log records everything. | Requirements | `01_PRD_Hybrid_v3.0.md` Section 7.6.3 |
| **User Login & Session Workflow** | How users securely log in, how the system remembers them, and how the "Terminate" logout clears all traces. | Design | `02_SAD_Sovereign_Hybrid.md` Section 5.1 |
| **Material Shock Simulation Workflow** | What happens when the CEO moves the Volatility Slider: instant recalculation in the browser, no server delay. | Design | `02_SAD_Sovereign_Hybrid.md` Section 6.1 |
| **Peachtree File Ingestion Workflow** | How the system reads a Peachtree export: detects headers, cleans data, matches accounts, and quarantines unknowns. | Design | `02_SAD_Sovereign_Hybrid.md` Section 4 |
| **Disaster Recovery Workflow** | The emergency procedure if the server fails: provision spare hardware, run restore script, validate system. | Deployment | `04_Risk_Register_DR_Plan.md` Section 6 |

---

## 4. Section B: System State Machines

A "State Machine" defines the different statuses an item can have and the rules for moving from one status to another. This ensures business rules are enforced automatically.

| State Machine Name | What It Tracks | Possible Statuses | Where to Find It |
| :--- | :--- | :--- | :--- |
| **Monthly Period State** | The status of a financial period (month). | `OPEN` → `STAGED` (file uploaded) → `MAPPED` (suspense resolved) → `RECONCILED` (purity check passed) → `CLOSED` (locked, no further changes). | Database: `monthly_snapshots` and application logic. |
| **Production Plan State** | The status of a weekly production plan. | `DRAFT` (generated but not approved) → `APPROVED` (CEO/Plant Lead sign‑off) → `EXECUTING` (shop floor active) → `COMPLETED` (variance calculated). | Database: `production_plan.status` |
| **BOM Change Request State** | The status of a proposed change to a product recipe. | `PROPOSED` → `PENDING_APPROVAL` → `APPROVED` or `REJECTED` → `COMMITTED`. | Database: `bom_change_requests` (future table) |
| **Purchase Requisition State** | The status of an automatically generated material order request. | `PENDING` → `APPROVED` (Finance) → `ORDERED` (PO issued) → `RECEIVED` (goods arrived). | Database: `purchase_requisitions.status` |

---

## 5. Section C: Database Tables (Where Information Lives)

The system stores all its data in a MySQL database. Each table holds a specific type of information.

### 5.1 Core Costing Tables

| Table Name | What It Stores | Key Information |
| :--- | :--- | :--- |
| `sku_master` | The master list of all products. | 2.0L, 1.2L, 0.6L, 0.35L, machine speeds, preform weights. |
| `material_registry` | The master list of all raw materials and their standard costs. | Preforms, caps, labels, film, glue, water. |
| `bom_definitions` | The exact recipe (Bill of Materials) for each product. | How many grams of preform, caps, labels per bottle, including waste factors. |
| `cost_allocations` | The final calculated cost per product per month, broken down by cost pool. | Direct Material, Direct Labor, Factory Overhead, etc. |
| `monthly_snapshots` | A frozen record of costs for each month. Used for historical comparisons. | Prevents past data from being accidentally changed. |
| `budget_targets` | Annual budget targets per SKU and cost pool. | Fiscal year, amount. |
| `audit_pack_log` | Log of generated audit packs. | Period, file hash, generated by. |

### 5.2 Peachtree Integration Tables

| Table Name | What It Stores | Key Information |
| :--- | :--- | :--- |
| `ledger_mappings` | The rulebook that maps Peachtree account numbers to internal cost categories. | Account `5110` → Direct Materials. |
| `stg_ledger_entries` | Temporary holding area for raw data from a Peachtree file before it is processed. | Raw, uncleaned data. |
| `gl_balances` | The cleaned, official monthly balances for each Peachtree account. | The "Single Source of Truth" for actual expenses. |
| `suspense_pool` | A quarantine area for Peachtree accounts that could not be automatically mapped. | Requires manual review by Finance Manager. |

### 5.3 Variance Analysis Tables (1% Expert Refinements)

| Table Name | What It Stores | Key Information |
| :--- | :--- | :--- |
| `production_logs` | Daily actual production data entered by the Plant Lead. | Bottles produced, preforms actually used, film actually used. |
| `material_price_history` | A record of the *actual* prices paid for materials (from supplier invoices). | Used to calculate Price Variance. |
| `variance_summary` | Pre‑calculated summary of Usage Variance and Price Variance by product and month. | Powers the Variance Executive Card on the dashboard. |
| `spc_control_limits` | Rolling statistics and control limits for variance monitoring. | Mean, stddev, UCL, LCL per SKU/component. |
| `spc_anomaly_log` | Immutable log of detected SPC anomalies with acknowledgment status. | Severity, z‑score, period, acknowledged by. |

### 5.4 Pillar 8 Optimization Tables

| Table Name | What It Stores | Key Information |
| :--- | :--- | :--- |
| `demand_forecast` | Weekly sales forecasts for each product. | Used to calculate optimal batch sizes and safety stock. |
| `changeover_matrix` | The time and cost required to switch production from one product to another. | Used by the sequencing engine. |
| `warehouse_capacity` | Physical limits on how much inventory can be stored. | Prevents the system from planning runs that exceed available space. |
| `production_plan` | The official optimized weekly production schedule. | The "Production Wheel." |
| `safety_stock_levels` | Calculated buffer inventory levels for each product. | Ensures 98% service level. |
| `purchase_requisitions` | Automatically generated requests to order raw materials. | Sent to Purchasing department. |
| `labor_skills` | A list of operators and their skills. | Used for shift scheduling. |
| `shift_schedule` | The planned operator assignments for each shift. | Aligns labor with production needs. |

### 5.5 Security and Audit Tables

| Table Name | What It Stores | Key Information |
| :--- | :--- | :--- |
| `sys_users` | Usernames and encrypted passwords for all system users. | CEO, Finance, Plant, Auditor. |
| `audit_logs` | A permanent, unchangeable record of every sensitive action. | Who changed what, when, and the exact old/new values. |

---

## 6. Section D: API Endpoints (How Systems Talk to Each Other)

An "API Endpoint" is a specific web address that the Frontend (user interface) calls to request data or perform an action on the Server.

| Endpoint Category | Example Endpoint | What It Does | Who Can Use It |
| :--- | :--- | :--- | :--- |
| **Authentication** | `POST /api/v1/auth/login` | Logs a user in and returns a security token. | Everyone |
| **Authentication** | `POST /api/v1/auth/logout` | Logs a user out and invalidates their token. | Everyone |
| **SKU Data** | `GET /api/v1/skus` | Returns a list of all products and their basic information. | All logged‑in users |
| **Costing** | `GET /api/v1/skus/:id/cost` | Returns the detailed cost breakdown for a specific product. | All logged‑in users |
| **Simulation** | `POST /api/v1/simulate/shock` | Simulates a material price shock and returns new margins. | CEO, Finance |
| **Simulation** | `POST /api/v1/simulate/commit` | Permanently saves a new cost baseline. | CEO only |
| **Reconciliation** | `POST /api/v1/reconciliation/upload` | Uploads a Peachtree file for processing. | Finance only |
| **Reconciliation** | `GET /api/v1/reconciliation/suspense` | Returns a list of unmapped accounts needing attention. | Finance only |
| **Reconciliation** | `POST /api/v1/reconciliation/map` | Manually maps an unmapped account to a cost category. | Finance only |
| **Variance** | `GET /api/v1/variance/summary` | Returns the dual‑variance summary for executive review. | CEO, Finance |
| **Production Logs** | `POST /api/v1/production-logs` | Saves actual daily production data. | Plant Lead |
| **Pillar 8** | `POST /api/v1/or/plan/generate` | Generates an optimized weekly production plan. | Plant Lead, CEO |
| **Pillar 8** | `GET /api/v1/or/plan/current` | Returns the currently active production plan. | Plant Lead, CEO |
| **AI** | `GET /api/v1/ai/summary` | Returns the automated daily executive summary. | CEO, Finance |
| **SPC** | `GET /spc/anomalies/pending` | Returns list of unacknowledged anomalies. | CEO, Finance, Plant |
| **SPC** | `POST /spc/anomalies/:id/acknowledge` | Marks an anomaly as reviewed. | CEO, Finance |
| **SPC** | `GET /spc/chart` | Returns control chart data for visualization. | CEO, Finance, Plant |
| **SPC** | `POST /spc/refresh` | Manually triggers recalculation of control limits. | CEO |
| **Budget** | `POST /budget/targets` | Set budget targets | Finance, Executive |
| **Budget** | `GET /budget/targets` | Get budget targets | Finance, Executive |
| **Budget** | `GET /budget/variance` | Get budget vs. actual | Finance, Executive |
| **Budget** | `GET /budget/summary` | Dashboard summary | Finance, Executive |
| **Audit Pack** | `POST /audit-pack/generate` | Generate PDF | Finance, Executive, Auditor |
| **Audit Pack** | `GET /audit-pack/download/{file}` | Download PDF | Finance, Executive, Auditor |
| **Audit Pack** | `GET /audit-pack/history` | List generated packs | Finance, Executive, Auditor |
| **Glance** | `GET /glance-data` | Mobile KPI data | All authenticated |

*A complete, technical specification of every endpoint is available in the file `10_OpenAPI_Spec_v1.0.yaml`.*

---

## 7. Section E: User Interface Screens and Components

The user interface is built from reusable "components." This section lists the main screens and the key components on each.

### 7.1 Desktop Screens

| Screen Name | Primary User | Key Components | Purpose |
| :--- | :--- | :--- | :--- |
| **Login Page** | All users | Username/password fields, Login button. | Secure entry point. |
| **Executive Dashboard** | CEO, Finance | `KpiPulse` cards, `VolatilitySlider`, `ForensicLedger` table, `VarianceExecutiveCard`, `AISummaryCard`, `ProductionWheel` Gantt chart. | The main command center. Shows real‑time margins, enables simulations, and highlights variances. |
| **Reconciliation Page** | Finance | `FileUpload`, `SuspensePool` list, `SummaryWidget`, `PurityWidget`. | Where the Finance Manager processes the monthly Peachtree file. |
| **Plant Operations Page** | Plant Lead | `MachineMinutesEntry` form, `ProductionLogEntry` form. | Where the Plant Lead enters daily production data. |
| `BudgetForm.jsx` | Finance | Input annual budget targets. |
| `BudgetVarianceCard.jsx` | Dashboard | Display YTD budget variance. |
| `AuditPackGenerator.jsx` | Finance/Auditor | Generate and download audit packs. |
| `GlancePage.jsx` | Mobile | Lightweight KPI view for PWA. |

### 7.2 Mobile / Tablet Components

| Component Name | Purpose | Key Features |
| :--- | :--- | :--- |
| `BottomDock` | Main navigation on a tablet. | Large, thumb‑friendly buttons for Dashboard, Plant, Simulate, Profile. |
| `SkuCard` | Displays product information in a card format (instead of a table row). | Shows key metrics, cost, and variance. Swipeable. |
| `MachineMinutesEntry` | Large, easy‑to‑use input fields for entering machine run times. | Optimized for touch input on the factory floor. |

---

## 8. Section F: Testing and Validation Scripts

These scripts are used to verify that the system is working correctly and meeting its performance targets.

| Script Name | What It Does | When It Is Run | Where to Find It |
| :--- | :--- | :--- | :--- |
| `runTruthTests.js` | Compares the Costing Engine's output against a trusted Excel baseline. Ensures variance <0.5%. | Week 9 (Gate G1) | `scripts/runTruthTests.js` |
| `checkGateG2.js` | Verifies that 100% of Peachtree expenses are mapped and suspense pool is <1%. | Week 13 (Gate G2) | `scripts/checkGateG2.js` |
| `uat_variance.js` | Compares system margins against official audit margins using live data. Ensures portfolio‑wide variance <1%. | Week 19 (UAT) | `scripts/uat_variance.js` |
| `loadTest.js` | Simulates many users accessing the system simultaneously to verify API response times remain <200ms. | Week 16 (Performance Profiling) | `scripts/loadTest.js` |
| `lighthouse.js` | Measures the frontend dashboard load time to ensure it is <1.5 seconds. | Week 16 (Performance Profiling) | `scripts/lighthouse.js` |

---

## 9. Section G: Deployment and Operations Scripts

These scripts are used by Plant IT to install, maintain, and recover the system.

| Script Name | What It Does | When It Is Used | Where to Find It |
| :--- | :--- | :--- | :--- |
| `install.sh` | Automates the complete installation of the South Spring Suite on a fresh Ubuntu 22.04 server. | Initial deployment (Week 17) | `scripts/install.sh` |
| `restore.sh` | Automates disaster recovery: restores the database from the latest backup and restarts all services. | Emergency recovery (Week 18) | `scripts/restore.sh` |
| `backup.sh` | Creates a compressed backup of the entire database. | Runs automatically every 15 minutes via systemd timer. | `scripts/backup.sh` |
| `southspring-api.service` | A configuration file that tells the operating system how to start, stop, and monitor the backend server. | Installed on the server during deployment. | `/etc/systemd/system/` |
| `nginx.conf` | The configuration file for the web server that handles incoming browser requests. | Installed on the server during deployment. | `/etc/nginx/sites-available/` |

---

## 10. Section H: Governance and Planning Documents

These are the foundational documents that define *what* we are building and *why*.

| Document Name | Purpose | File Name |
| :--- | :--- | :--- |
| **Product Requirements Document (PRD)** | The "Constitutional Law" of the system. Defines all features and business rules. | `01_PRD_Hybrid_v3.0.md` |
| **System Architecture Document (SAD)** | The technical blueprint. Describes how the system is built. | `02_SAD_Sovereign_Hybrid.md` |
| **Architecture Decision Records (ADR)** | Explains *why* we made key technical choices. | `03_ADR_Index.md` |
| **Risk Register & DR Plan** | Lists project risks, mitigation strategies, and disaster recovery procedures. | `04_Risk_Register_DR_Plan.md` |
| **1% Expert Refinements Addendum** | Documents the additional precision and accountability features. | `05_Expert_Refinements_Addendum.md` |
| **Pillar 8 Implementation Guide** | Detailed specification for the production optimization module. | `06_Pillar8_Implementation.md` |
| **AI Feasibility Report** | Evaluates the viability of AI‑powered forecasting and summaries. | `07_AI_Feasibility_Report.md` |
| **SDLC Master Inventory** | This document. The master catalog of all project artifacts. | `08_SDLC_Master_Inventory.md` |
| **Database Schema** | The complete SQL script that creates all database tables. | `09_Database_Schema_v1.0.sql` |
| **OpenAPI Specification** | The technical contract for all API endpoints. | `10_OpenAPI_Spec_v1.0.yaml` |
| **Deployment Runbook** | Step‑by‑step instructions for installing the system in production. | `11_Deployment_Runbook.md` |
| **Survival Runbook** | Emergency procedures for system failure. | `12_Survival_Runbook.md` |
| **UAT Test Plan** | Test cases for user acceptance testing. | `13_UAT_Test_Plan.md` |
| **Training Checklists** | Role‑specific training agendas and sign‑off sheets. | `14_Training_Checklists.md` |
| **Gate Sign‑Off Sheets** | Formal approval documents for each project gate (G0‑G4). | `15_Gate_SignOff_Sheets.md` |
| **Glossary** | Definitions of all business and technical terms. | `16_Glossary.md` |
| **Change Log** | Version history of all documentation. | `17_Change_Log.md` |

---

## 11. Quick Reference: Who Needs to Know What

| Role | Focus On These Sections |
| :--- | :--- |
| **CEO** | Section A (Workflows), Section E (Dashboard), Section H (PRD, Risk Register) |
| **Finance Manager** | Section A (Monthly Close Workflow), Section C (Peachtree Tables), Section D (Reconciliation APIs), Section F (UAT Scripts) |
| **Plant Lead** | Section A (Production Workflow), Section C (Pillar 8 Tables), Section E (Plant Operations Page) |
| **IT Support** | Section G (Deployment Scripts), Section H (Survival Runbook, Deployment Runbook) |
| **Developer** | All Sections. The entire inventory is your implementation guide. |
| **Auditor** | Section B (State Machines), Section C (Audit Tables), Section H (ADR, Risk Register) |

---

**End of SDLC Master Inventory v1.0**