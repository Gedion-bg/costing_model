# Document Change Log
## South Spring Suite v3.0 – Version History

**Document ID:** CHG‑LOG‑001  
**Version:** 1.0  
**Status:** Living Document – Updated with Each Revision  
**Primary Audience:** All Stakeholders, Auditors, Project Managers

---

## Purpose of This Log

This document records the complete version history of all formal documentation for the South Spring Suite v3.0 project. Each entry captures **what** changed, **when** it changed, **who** authorized or made the change, and a brief **description** of the modification.

Maintaining this log is essential for:
- **Audit Compliance:** Demonstrates proper change control and governance.
- **Traceability:** Allows any stakeholder to see the evolution of a requirement or design decision.
- **Collaboration:** Keeps distributed teams aligned on the current baseline.

---

## Change History

| Date | Version | Document(s) Affected | Description of Change | Author / Approver |
| :--- | :--- | :--- | :--- | :--- |
| 2026‑04‑15 | 1.0 | All Documents (01–17) | **Initial Baseline Creation.** Complete set of project documentation established, including PRD, SAD, ADR Index, Risk Register, Expert Refinements Addendum, Pillar 8 Implementation Guide, AI Feasibility Report, SDLC Master Inventory, Database Schema, OpenAPI Specification, Deployment Runbook, Survival Runbook, UAT Test Plan, Training Checklists, Gate Sign‑Off Sheets, Glossary, and this Change Log. All documents approved at Gate G0. | Lead Architect (approved by CEO, Finance Manager) |
| 2026‑04‑21 | 1.1 | PRD, SAD, ADR‑012, Database Schema, Risk Register, OpenAPI | **Added Automated Anomaly Detection (SPC).** New tables `spc_control_limits`, `spc_anomaly_log`. New SPC service, API endpoints, and frontend widgets. | Lead Architect |
| 2026‑04‑21 | 1.5 | PRD, SAD, ADR‑013/014/015, Database Schema, Risk Register, OpenAPI, SDLC Inventory | **Added Budget vs. Actual Module, Automated Auditor's Report Generator, and Executive Mobile Glance Widget.** New tables `budget_targets`, `audit_pack_log`. New frontend components and routes. | Lead Architect |
| | | | | |
| | | | | |
| | | | | |

---

## How to Use This Log

1. **When a document is updated:**
   - Increment the document's internal version number (e.g., from 1.0 to 1.1).
   - Add a new row to the table above.
   - Record the date, version, affected document(s), a clear description of the change, and the name of the person who authorized or made the change.

2. **Version Numbering Convention:**
   - **Major Release (X.0):** Significant new content, a new pillar, or a gate approval milestone.
   - **Minor Update (X.Y):** Clarifications, corrections, or small additions that do not alter core requirements.

3. **Approval:**
   - All changes to baseline documents (PRD, SAD, ADR, Risk Register) must be approved via the **Change Control Board (CCB)** process defined in the Risk Register.
   - Minor updates (typo fixes, formatting) may be made by the Lead Architect without formal CCB review but must still be logged.

---

## Document Version Summary (Baseline)

The table below shows the current version of each document in the baseline.

| # | Document Name | Current Version | Last Updated |
| :--- | :--- | :--- | :--- |
| 00 | Master Index (README) | 1.0 | 2026‑04‑15 |
| 01 | Product Requirements Document (PRD) | 1.0 | 2026‑04‑15 |
| 02 | System Architecture Document (SAD) | 1.0 | 2026‑04‑15 |
| 03 | Architecture Decision Records (ADR) | 1.0 | 2026‑04‑15 |
| 04 | Risk Register & DR Plan | 1.0 | 2026‑04‑15 |
| 05 | 1% Expert Refinements Addendum | 1.0 | 2026‑04‑15 |
| 06 | Pillar 8 Implementation Guide | 1.0 | 2026‑04‑15 |
| 07 | AI Feasibility Report | 1.0 | 2026‑04‑15 |
| 08 | SDLC Master Inventory | 1.0 | 2026‑04‑15 |
| 09 | Database Schema | 1.0 | 2026‑04‑15 |
| 10 | OpenAPI Specification | 1.0 | 2026‑04‑15 |
| 11 | Deployment Runbook | 1.0 | 2026‑04‑15 |
| 12 | Survival Runbook | 1.0 | 2026‑04‑15 |
| 13 | UAT Test Plan | 1.0 | 2026‑04‑15 |
| 14 | Training Checklists | 1.0 | 2026‑04‑15 |
| 15 | Gate Sign‑Off Sheets | 1.0 | 2026‑04‑15 |
| 16 | Glossary of Terms | 1.0 | 2026‑04‑15 |
| 17 | Change Log (this document) | 1.0 | 2026‑04‑15 |

---

**End of Change Log v1.0**