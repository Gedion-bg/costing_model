# Environmental & Risk Planning Document
## South Spring Suite v3.0 – Protecting the Investment

**Document ID:** RISK‑SS‑001  
**Version:** 1.0  
**Status:** Approved for Gate G0  
**Primary Audience:** Executive Leadership, Finance, Plant Management, IT Support

---

## Table of Contents

1. [Executive Summary](#1-executive-summary)
2. [What We Assume About the Plant Environment](#2-what-we-assume-about-the-plant-environment)
3. [Recovery Targets: How Fast We Can Recover from a Disaster](#3-recovery-targets-how-fast-we-can-recover-from-a-disaster)
4. [The Change Control Board: How We Approve Future Modifications](#4-the-change-control-board-how-we-approve-future-modifications)
5. [Risk Register: What Could Go Wrong and How We Will Handle It](#5-risk-register-what-could-go-wrong-and-how-we-will-handle-it)
6. [Disaster Recovery Plan: Step‑by‑Step Emergency Procedures](#6-disaster-recovery-plan-step-by-step-emergency-procedures)
7. [Formal Acknowledgment and Sign‑Off](#7-formal-acknowledgment-and-sign-off)

---

## 1. Executive Summary

This document serves two critical purposes for the South Spring Suite project:

1. **It sets clear expectations** about the physical environment the system needs to operate reliably. If the plant's infrastructure differs from these assumptions, we have a plan to adapt.
2. **It defines our emergency preparedness.** It answers the question: *"If the server fails completely on a Tuesday morning, how long until the system is back online, and how much data will we lose?"*

This document also establishes a formal **Change Control Board (CCB)** to govern all future modifications to the system. This ensures that the system remains stable, accurate, and aligned with business needs long after the initial project is complete.

**The key takeaway for management:**
> We have designed the system, and the processes around it, to recover from a total server failure in **under 4 hours**, with **at most 15 minutes of lost data entry**. We have identified the major risks and have specific, actionable plans to address each one.

---

## 2. What We Assume About the Plant Environment

The South Spring Suite is designed to run on a single computer located in the plant's server room. For the system to perform reliably, we are making the following assumptions about that environment. If any of these assumptions prove to be incorrect, the "Mitigation" column describes our backup plan.

| Category | Our Assumption | What We Will Do If This Is Wrong |
| :--- | :--- | :--- |
| **Electrical Power** | The server room has an Uninterruptible Power Supply (UPS) that can provide at least **30 minutes** of backup power during a mains outage. | The system includes an automatic shutdown script. If power is lost and the UPS battery runs low, the system will safely close all files and shut down before power is cut. When power returns, it will restart automatically. |
| **Server Hardware** | The server meets or exceeds these specifications: **16 GB of RAM**, **4 processor cores**, and a **100 GB Solid‑State Drive (SSD)** . | The system can run with reduced performance on a machine with only 8 GB of RAM. If necessary, we can use a high‑end laptop as a temporary server. |
| **Computer Network** | The server is connected to the plant's local network with a **static (fixed) IP address** and a reliable wired connection. | If the plant uses dynamic addresses, the system can be accessed by its computer name (`southspring.local`). The application also functions perfectly if accessed directly by its IP address. |
| **Peachtree Data Exports** | The Finance Manager is able to export the General Ledger Trial Balance report from Peachtree as an **Excel (.xlsx) or CSV (.csv)** file each month. | The system includes a manual data entry screen as a last‑resort fallback. This is not ideal, but it ensures the monthly close process can continue even if the export format changes unexpectedly. |
| **Backup Storage** | A **Network Attached Storage (NAS)** device is available on the local network with enough free space to store 30 days of backups. | If a NAS is not available, the system will automatically save backups to a **local USB hard drive** connected directly to the server. A daily email reminder will prompt IT staff to rotate the backup drive. |
| **Internet Connectivity** | A constant internet connection is **not required** for core operations. The system works perfectly offline. Internet is only needed for optional future features (like AI forecasting). | No mitigation needed. This is a core design strength of the system. |

---

## 3. Recovery Targets: How Fast We Can Recover from a Disaster

In the event of a major failure—such as a server hardware crash, a fire, or a severe operating system corruption—we have defined two critical recovery targets. These are our promises to the business.

| Target | Definition | Our Commitment | How We Will Achieve It |
| :--- | :--- | :--- | :--- |
| **RTO (Recovery Time Objective)** | The maximum amount of time from the moment a failure is declared until the South Spring Suite is fully operational again. | **4 Hours** | We maintain a "Cold Spare" server (or a ready‑to‑use laptop). We have an automated `restore.sh` script that rebuilds the entire system from a backup in under two hours. |
| **RPO (Recovery Point Objective)** | The maximum acceptable amount of data loss, measured in time. If the server fails at 2:00 PM, how much data entry are we willing to lose? | **15 Minutes** | The database is automatically backed up **every 15 minutes** to a separate storage device. In a disaster, we restore the most recent backup. |

**Plain English Example:** If the server crashes at 10:00 AM, we commit to having the system back online and usable by **2:00 PM the same day**, and we will have lost **at most the production data entered between 9:45 AM and 10:00 AM**.

---

## 4. The Change Control Board: How We Approve Future Modifications

Once the South Spring Suite is live, it will become a critical part of daily operations. To prevent unauthorized or poorly considered changes from disrupting the business, we are establishing a **Change Control Board (CCB)** .

### 4.1 Purpose of the CCB

The CCB is responsible for reviewing and approving **any change** that could affect:
- The way product costs are calculated.
- The way expenses are mapped from Peachtree.
- The security permissions of users.
- The server hardware or software configuration.

### 4.2 CCB Members

| Role | Responsibility | Voting Power |
| :--- | :--- | :--- |
| **CEO (or designated executive)** | Chairperson. Ensures changes align with business strategy. | Tie‑Breaking Vote |
| **Finance Manager** | Represents the integrity of financial data. | Yes |
| **Lead Architect (or IT Manager)** | Assesses the technical impact and effort required. | Yes |
| **Plant Lead** | Provides input on operational impact. | Advisory (Non‑Voting) |

### 4.3 How a Change Is Requested and Approved

1. **Request:** Any stakeholder submits a simple **Change Request Form** describing what they want to change and why.
2. **Analysis:** The Lead Architect has 2 business days to estimate the time, cost, and risk of the change.
3. **Review:** The CCB meets (in person or remotely) within 5 business days.
4. **Decision:** A majority vote of the voting members (2 out of 3) is required for approval.
5. **Documentation:** All approved changes are recorded in the project's permanent records.

### 4.4 Emergency Changes

If the system is **completely down** or producing **demonstrably incorrect financial results**, the Lead Architect is authorized to implement an emergency fix immediately. This fix must be reviewed and formally approved by the CCB within 48 hours.

---

## 5. Risk Register: What Could Go Wrong and How We Will Handle It

This table identifies the most significant risks to the successful delivery and operation of the South Spring Suite. Each risk has a pre‑defined mitigation strategy and a clear "trigger" for when we activate our contingency plan.

| Risk ID | Risk Description | Probability | Impact | Our Mitigation Strategy | Contingency Plan (If It Happens) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **R‑001** | The format of the Peachtree export file changes unexpectedly (e.g., column names are altered). | Medium | High | The Integration Port uses "fuzzy matching" to find the correct columns even if headers are slightly renamed. | If the parser cannot read the file, we fall back to a manual data entry screen. The project schedule includes a buffer week to address this if needed. |
| **R‑002** | The Finance Manager is unavailable (sick leave, vacation) during a critical sign‑off period. | Low | High | A deputy in the Finance department is trained on the system and authorized to sign off remotely via email. | If no deputy is available, the project schedule slips by up to one week. This is acceptable within the project buffer. |
| **R‑003** | The new server hardware is delayed in procurement and does not arrive on time. | Medium | Medium | We initiate the procurement process early (Week 14). | We will use a high‑performance laptop as a temporary server for User Acceptance Testing (UAT). The system is fully functional on a laptop. |
| **R‑004** | The CEO requests a significant change to the pricing rules midway through development. | Medium | Medium | The Change Control Board process requires a 1‑week notice and a formal impact assessment. | The schedule impact is evaluated on a case‑by‑case basis. Minor changes are absorbed by the buffer weeks; major changes may require a formal extension. |
| **R‑005** | The demand forecasts used by Pillar 8 are inaccurate, leading to poor production recommendations. | Medium | High | The system uses a weighted moving average of actual sales history. The Plant Lead can manually override the forecast. | We track forecast accuracy on a weekly basis. If accuracy drops below 80%, the CCB reviews and may switch to manual planning temporarily. |
| **R‑006** | The `changeover_matrix` (time to switch between products) contains incorrect times. | Medium | Medium | We seed the matrix with the manufacturer's standard times (15 minutes). The Plant Lead updates it with actual observed times during UAT. | The system flags any sequence where actual changeover time exceeds the planned time by more than 10%. This triggers a manual review. |
| **R‑007** | A user accidentally enters incorrect production data (e.g., types 10,000 instead of 1,000 preforms). | Low | High | The data entry screen includes validation rules. For example, the number of preforms issued cannot be less than the number of bottles produced. | An approval workflow allows a supervisor to correct the entry, and all corrections are permanently logged in the Audit Trail. |
| **R‑008** | The plant experiences a power outage that exceeds the UPS battery runtime. | Low | High | The system includes a graceful shutdown script that safely closes the database before power is cut. | When power is restored, the database automatically recovers. If any corruption occurs, we restore the latest 15‑minute backup. |

| **R‑013** | **Operational** | False positives from SPC anomaly detection cause alert fatigue or unnecessary investigations. | Low | Medium | **Severity classification:** Only Critical (3σ) and Alert (2σ) trigger dashboard notifications; Warning (1.5σ) is logged but not prominently displayed. Anomalies must be **acknowledged** by a user, creating an audit trail. | If alert frequency exceeds 5 per month, CCB reviews control limit parameters (e.g., increase lookback window). |

| **R‑014** | **Financial** | Inaccurate budget targets lead to misleading variance signals. | Low | Medium | Budgets are reviewed and approved by Finance Manager and CEO before lock. Historical actuals are displayed during budget entry for reference. | If budget variance exceeds 20% for two consecutive months, CCB reviews budget assumptions. |
| **R‑015** | **Operational** | Generated audit pack PDFs accumulate on server, consuming disk space. | Low | Low | Implement a retention policy: delete PDFs older than 90 days. Logs remain in database. | If disk usage exceeds 80%, manual cleanup triggered. |
| **R‑016** | **Technical** | Periodic background sync fails on some browsers/devices. | Medium | Low | One‑shot sync is registered as a fallback. Manual refresh always available. | No action required; feature degrades gracefully. |
---


## 6. Disaster Recovery Plan: Step‑by‑Step Emergency Procedures

This section provides a high‑level overview of the recovery process. The detailed technical commands are documented in the separate **Survival Runbook** (`12_Survival_Runbook.md`), which is printed and kept in the server room.

### Scenario: Complete Server Failure (Hardware Dead)

**Trigger:** The South Spring Suite is inaccessible. IT confirms the server will not power on.

| Step | Action | Responsible Person | Estimated Time |
| :--- | :--- | :--- | :--- |
| 1 | **Declare Emergency.** Notify the CEO and Finance Manager that the system is down and recovery has started. | Lead Architect or Plant IT | 5 minutes |
| 2 | **Prepare Replacement Hardware.** Retrieve the "Cold Spare" machine from storage. Install a fresh copy of the Ubuntu operating system. | Plant IT | 1 hour |
| 3 | **Run Recovery Script.** Execute the automated `restore.sh` script. This script installs all necessary software, copies the application files, and restores the latest database backup from the NAS. | Lead Architect or Plant IT | 30 minutes |
| 4 | **Validate System.** Open a web browser and log in to the South Spring Suite. Verify that the dashboard loads and shows the most recent data. | Lead Architect | 15 minutes |
| 5 | **Finance Verification.** The Finance Manager logs in and confirms that the General Ledger balance for the current period matches their records. | Finance Manager | 30 minutes |
| 6 | **Declare Recovery Complete.** Notify all users that the system is back online. | Lead Architect | 5 minutes |

**Total Estimated Recovery Time: 2 hours 25 minutes** (Well within the 4‑hour RTO commitment).

### Post‑Recovery Actions
1. Investigate the root cause of the server failure and replace faulty hardware.
2. Verify that the automatic backup timer is active on the new server.
3. Document the incident in the Change Control Board meeting minutes.

---

## 7. Formal Acknowledgment and Sign‑Off

By signing below, the stakeholders acknowledge that they have reviewed and accepted the **Infrastructure Assumptions**, **Recovery Targets**, **Change Control Board Charter**, and **Risk Register** defined in this document.

| Role | Name | Signature | Date |
| :--- | :--- | :--- | :--- |
| **CEO** | | | |
| **Finance Manager** | | | |
| **Lead Architect** | | | |

---

**End of Environmental & Risk Planning Document v1.0**