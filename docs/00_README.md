# South Spring Suite v3.0 – Sovereign Costing & Optimization Platform

**Document ID:** DOC‑MASTER‑001  
**Version:** 1.0  
**Status:** **Living Document – Gate G0 Approved**  
**Last Updated:** [Insert Date]  
**Repository:** `South_Spring/`

---

## 1. Project Overview

The **South Spring Suite v3.0** is a 1% Expert‑Level Enterprise Costing Engine designed for a water bottling plant in Ethiopia. It bridges the gap between the **Factory Floor** (machine minutes, grams of glue, changeover friction) and the **Boardroom** (Birr margin, variance analysis, EBITDA). The system replaces fragile Excel models with a **Sovereign, Audit‑Ready Single Source of Truth**.

### Key Capabilities
- **8‑Pillar Architecture** covering costing, BOM governance, Peachtree integration, scenario simulation, and prescriptive production optimization (Pillar 8).
- **Mathematical Precision:** All financial calculations use `DECIMAL(18,4)` and `decimal.js` to eliminate floating‑point "ghost losses."
- **Dual‑Variance Engine:** Separates **Usage Variance** (plant efficiency) from **Price Variance** (procurement performance).
- **100% GL Spend Mapping:** The Integration Port (Pillar 7) ensures every Birr of operating expense is allocated to an SKU.
- **Offline‑First Mobile UI:** Plant Lead can enter production logs and machine minutes on a tablet without Wi‑Fi.
- **Zero‑Config Native Ubuntu Deployment:** Restores from bare metal in <4 hours (RTO) with <15 minutes data loss (RPO).

---

## 2. Documentation Index (The "Source of Truth")

This repository contains the complete **System Development Life Cycle (SDLC)** documentation. All files are version‑controlled and serve as the binding contract for development, deployment, and operation.

| # | File | Description | Primary Audience |
| :--- | :--- | :--- | :--- |
| **00** | `00_README.md` | **This file.** Master index and quick reference. | All |
| **01** | `01_PRD_Hybrid_v3.0.md` | **Product Requirements Document.** The "Constitutional Law" defining business objectives, 8 Pillars, actor model, mathematical engine, COA matrix, and success metrics (KPIs). | CEO, Finance, Architect |
| **02** | `02_SAD_Sovereign_Hybrid.md` | **System Architecture Document.** The technical blueprint with C4 model diagrams, component architecture, technology stack freeze, data architecture, and deployment strategy. | Architect, Developers |
| **03** | `03_ADR_Index.md` | **Architecture Decision Records.** 11 ADRs documenting *why* critical technical choices were made (e.g., Native Ubuntu, JWT, decimal.js, Pillar 8). | Architect, Developers |
| **04** | `04_Risk_Register_DR_Plan.md` | **Environmental & Risk Planning.** Infrastructure assumptions, RTO/RPO definitions, Change Control Board (CCB) charter, risk register (R‑001 to R‑012), and Disaster Recovery Plan. | CEO, Finance, Plant IT |
| **05** | `05_Expert_Refinements_Addendum.md` | **1% Expert Refinements.** Standardized component IDs (PF‑200, CAP‑STD), waste factors, shrink film & glue consumption, dual‑variance framework, and enhanced audit schemas. | Finance, Plant Lead |
| **06** | `06_Pillar8_Implementation.md` | **Pillar 8: Advanced Operations Research.** Complete specification for EPQ batch sizing, TSP sequencing, safety stock, MRP explosion, and labor scheduling. | Plant Lead, Architect |
| **07** | `07_AI_Feasibility_Report.md` | **AI & Predictive Intelligence.** Evaluation of PET resin forecasting (ARIMA) and NLG executive summaries. Includes technical approach and resource requirements. | CEO, Finance |
| **08** | `08_SDLC_Master_Inventory.md` | **SDLC Workflow & Schema Inventory.** Catalog of every workflow, state machine, database table, API endpoint, UI component, test script, and deployment artifact. **The definitive "Table of Contents" for the entire project.** | All |
| **09** | `09_Database_Schema_v1.0.sql` | **MySQL Schema – Version 1.0.** Complete `CREATE TABLE` statements for all 20+ tables with indexes, foreign keys, and seed data. | Developers, DBA |
| **10** | `10_OpenAPI_Spec_v1.0.yaml` | **OpenAPI 3.0 Specification.** Full API contract for all endpoints (auth, SKUs, simulation, reconciliation, variance, Pillar 8, AI). | Frontend/Backend Developers |
| **11** | `11_Deployment_Runbook.md` | **Production Deployment Runbook.** Step‑by‑step provisioning for Ubuntu 22.04, `install.sh` usage, Nginx, SSL, systemd, and backup configuration. | Plant IT, Architect |
| **12** | `12_Survival_Runbook.md` | **Disaster Recovery Survival Runbook.** Emergency procedures for server failure, database corruption, and NAS unavailability. Includes contact info and recovery commands. | Plant IT |
| **13** | `13_UAT_Test_Plan.md` | **User Acceptance Test Plan (Gate G4).** Test cases for Finance Manager shadow accounting and portfolio‑wide variance validation. | Finance, QA |
| **14** | `14_Training_Checklists.md` | **Role‑Specific Training Checklists.** Agendas and sign‑off sheets for CEO, Finance Manager, Plant Lead, and Auditor. | All |
| **15** | `15_Gate_SignOff_Sheets.md` | **SIMS Gate Sign‑Off Sheets (G0–G4).** Formal approval documents for each validation gate. | CEO, Finance, Architect |
| **16** | `16_Glossary.md` | **Glossary of Terms.** Definitions of domain terms: BOM, COA, EPQ, TSP, RTO, RPO, FO_adj, Suspense Pool, Purity Breach, etc. | All |
| **17** | `17_Change_Log.md` | **Document Change Log.** Version history of all documentation files. | All |

---

## 3. Quick Navigation for Stakeholders

### For the CEO / Executive Sponsor
- **Start here:** `01_PRD_Hybrid_v3.0.md` Section 1 (Executive Summary) and Section 1.4 (KPIs).
- **Strategic Value:** `07_AI_Feasibility_Report.md` and `06_Pillar8_Implementation.md` (Quantified Benefits).
- **Sign‑Off Required:** `15_Gate_SignOff_Sheets.md` (Gates G0, G3, G4).

### For the Finance Manager
- **Daily Operations:** `01_PRD_Hybrid_v3.0.md` Section 5 (COA Matrix) and Section 7.6.1 (Monthly Close Workflow).
- **UAT Execution:** `13_UAT_Test_Plan.md`.
- **Training:** `14_Training_Checklists.md` (Finance Manager section).

### For the Plant Lead
- **Shop Floor Execution:** `06_Pillar8_Implementation.md` (Production Wheel) and `05_Expert_Refinements_Addendum.md` (BOM Standards).
- **Mobile App Usage:** `02_SAD_Sovereign_Hybrid.md` Section 7.3 and `14_Training_Checklists.md` (Plant Lead section).

### For the Lead Architect / Developer
- **Technical Blueprint:** `02_SAD_Sovereign_Hybrid.md` and `03_ADR_Index.md`.
- **Implementation Details:** `08_SDLC_Master_Inventory.md` (for file locations), `09_Database_Schema_v1.0.sql`, and `10_OpenAPI_Spec_v1.0.yaml`.
- **Deployment:** `11_Deployment_Runbook.md` and `12_Survival_Runbook.md`.

### For Plant IT / System Administrator
- **Installation & Backup:** `11_Deployment_Runbook.md` and the `scripts/` directory.
- **Emergency Recovery:** `12_Survival_Runbook.md` (print this and keep it in the server room).

---

## 4. SIMS Gate Schedule (High‑Level)

| Gate | Week | Deliverable | Signatories |
| :--- | :--- | :--- | :--- |
| **G0** | 4 | PRD, SAD, Risk Register approved | CEO, Finance, Architect |
| **G1** | 10 | CostingEngine variance <0.5% | Finance, Architect |
| **G2** | 13 | 100% GL Spend Mapped | Finance |
| **G3** | 16 | UX Acceptance + <200ms Latency | CEO, QA |
| **G4** | 20 | UAT <1% Variance + Training Complete | CEO, Finance, Plant |

---

## 5. Technology Stack (Frozen)

| Layer | Technology | Version |
| :--- | :--- | :--- |
| Backend | Node.js + Express | 20 LTS |
| Database | MySQL | 8.0 |
| Frontend | React + Vite | 18+ |
| Styling | Tailwind CSS | 3.x |
| Precision | decimal.js | Latest |
| Auth | JWT + bcrypt | Latest |
| Deployment | Native Ubuntu 22.04 + systemd | - |

---

## 6. How to Use This Repository

1. **All changes must be tracked in Git.** Commit messages should reference the document and section updated (e.g., `docs: update PRD Section 5.6 with Purity Breach Alert`).
2. **Documentation is the Single Source of Truth.** If a feature is not documented, it does not exist. If code deviates, the documentation is updated *before* the PR is merged.
3. **For new developers:** Start with `08_SDLC_Master_Inventory.md` to understand the project structure, then read `01_PRD_Hybrid_v3.0.md` and `02_SAD_Sovereign_Hybrid.md`.
4. **For audits:** The `04_Risk_Register_DR_Plan.md` and `15_Gate_SignOff_Sheets.md` provide evidence of governance and compliance.

---

## 7. Contact & Escalation

| Role | Name | Contact |
| :--- | :--- | :--- |
| Project Sponsor (CEO) | [Insert Name] | [Insert Email/Phone] |
| Lead Architect | [Insert Name] | [Insert Email/Phone] |
| Finance Manager | [Insert Name] | [Insert Email/Phone] |
| Plant IT Support | [Insert Name] | [Insert Email/Phone] |

---

**End of Master Index – Version 1.0**