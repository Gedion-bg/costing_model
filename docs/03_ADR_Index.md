
# Architecture Decision Records (ADR)
## South Spring Suite v3.0 – Key Design Decisions Explained

**Document ID:** ADR‑SS‑001  
**Version:** 1.0  
**Status:** Approved for Gate G0  
**Primary Audience:** Executive Leadership, Finance, Plant Management, IT Support

---

## Table of Contents

1. [What Are Architecture Decision Records?](#1-what-are-architecture-decision-records)
2. [Decision 1: Running on a Single Server Without Containers](#2-decision-1-running-on-a-single-server-without-containers)
3. [Decision 2: Doing the Heavy Math on the Server, Not the Browser](#3-decision-2-doing-the-heavy-math-on-the-server-not-the-browser)
4. [Decision 3: Choosing MySQL as Our Database](#4-decision-3-choosing-mysql-as-our-database)
5. [Decision 4: Using Hash Routing for Simple Web Addresses](#5-decision-4-using-hash-routing-for-simple-web-addresses)
6. [Decision 5: Stateless Login Using Tokens](#6-decision-5-stateless-login-using-tokens)
7. [Decision 6: Using a Special Math Library for Money Calculations](#7-decision-6-using-a-special-math-library-for-money-calculations)
8. [Decision 7: Keeping All Code in One Repository](#8-decision-7-keeping-all-code-in-one-repository)
9. [Decision 8: Detailed Activity Logging for Audits](#9-decision-8-detailed-activity-logging-for-audits)
10. [Decision 9: Graceful Error Handling Instead of Crashing](#10-decision-9-graceful-error-handling-instead-of-crashing)
11. [Decision 10: Using a Modern Build Tool for Faster Development](#11-decision-10-using-a-modern-build-tool-for-faster-development)
12. [Decision 11: Adding the Advanced Planning Module (Pillar 8)](#12-decision-11-adding-the-advanced-planning-module-pillar-8)

---

## 1. What Are Architecture Decision Records?

Building a complex business system involves making hundreds of small technical choices. Most of these choices are invisible to the end user, but they have a huge impact on the system's **cost**, **reliability**, and **ability to grow with the business**.

An **Architecture Decision Record (ADR)** is a simple one‑page document that captures a significant technical decision. It answers three questions:

1. **What was the situation or problem we faced?**
2. **What did we decide to do?**
3. **Why did we choose this path, and what are the consequences?**

This document collects the 11 most important decisions we made while designing the South Spring Suite. It serves as a permanent record for future managers, auditors, or IT staff who need to understand *why* the system was built the way it was.

---

## 2. Decision 1: Running on a Single Server Without Containers

**The Situation:**
We needed to decide how to install and run the software on the plant's computers. Modern software often uses complex packaging tools called "containers" (like Docker). These tools are powerful but require specialized knowledge to manage and troubleshoot.

**Our Decision:**
We decided **not** to use containers. Instead, we will install the software directly onto a single server running the Ubuntu operating system, using standard, well‑understood service management tools.

**Business Reason:**
- **Simplicity for Plant IT:** The IT staff at the plant is familiar with managing a standard Linux server. They can start, stop, and monitor the system using simple commands. There is no need to learn a new, complex technology.
- **Faster Disaster Recovery:** Restoring the system to a new server is a straightforward process of copying files and running a script. This reduces the risk of extended downtime during an emergency.
- **Lower Operational Cost:** We avoid the overhead of managing a container environment. The system uses fewer computing resources, meaning it can run efficiently on modest hardware.

---

## 3. Decision 2: Doing the Heavy Math on the Server, Not the Browser

**The Situation:**
We had to decide where the complex costing calculations (like allocating factory overhead to each bottle size) should be performed. One option was to do the math directly in the user's web browser (the "Frontend").

**Our Decision:**
We decided that **all financial calculations will be performed on the central Server (the "Backend")** . The user's browser only displays the final results.

**Business Reason:**
- **Single Source of Truth:** If the math is done in the browser, there is a risk that two different users could see slightly different numbers due to browser differences or outdated data. By centralizing the math on the server, we guarantee that **everyone sees the exact same margin**.
- **Security:** The core pricing formulas and cost logic are a valuable company asset. Keeping them on the server prevents anyone from easily inspecting or copying them.
- **Consistency for Audits:** When an auditor asks, "How was this cost calculated?" we can point to a single, unchanging piece of code on the server that produces the answer every time.

---

## 4. Decision 3: Choosing MySQL as Our Database

**The Situation:**
We needed to choose a database system to store all our information—product recipes, costs, user accounts, and production logs. There are many options available, ranging from modern "NoSQL" databases to traditional "Relational" databases.

**Our Decision:**
We chose **MySQL**, a world‑class, traditional relational database that has been the industry standard for decades.

**Business Reason:**
- **Data Integrity is Non‑Negotiable:** Financial data has strict rules. A bottle *must* have a recipe. An expense *must* belong to a category. MySQL enforces these rules at the database level. It physically prevents someone from accidentally deleting a raw material that is still being used in a product, which would corrupt the costing engine.
- **Proven Reliability:** MySQL is used by millions of businesses globally, from small shops to giants like Facebook. It is exceptionally stable and well‑understood by IT professionals.
- **Precision for Money:** MySQL has a built‑in "Decimal" data type that stores money values perfectly, eliminating the tiny rounding errors that can occur in other systems and add up to significant sums over millions of bottles.

---

## 5. Decision 4: Using Hash Routing for Simple Web Addresses

**The Situation:**
Web applications often require special configuration on the web server to handle page navigation correctly (e.g., making sure a refresh doesn't show a "Page Not Found" error). This usually requires an IT administrator to modify server settings.

**Our Decision:**
We used a technique called **"Hash Routing"** for all navigation within the application. You will notice a `#` symbol in the web address bar (e.g., `southspring.local/#/dashboard`).

**Business Reason:**
- **True "Zero‑Config" Deployment:** This technique completely bypasses the need for any special server configuration. The application works perfectly even if you simply copy the files to a basic file server. This makes initial installation and disaster recovery dramatically simpler.
- **Reduces IT Support Tickets:** There are no "404 Not Found" errors when a user bookmarks a page or refreshes their browser. This eliminates a common source of user frustration and IT support calls.

---

## 6. Decision 5: Stateless Login Using Tokens

**The Situation:**
We needed a secure way for users to log in and for the system to remember who they are as they move from page to page. The traditional method involves the server keeping a "memory" of every logged‑in user, which consumes server resources.

**Our Decision:**
We use a modern method called **Token‑Based Authentication (JWT)** . When a user logs in, the server gives their browser a secure, digital "ID badge" (a token). The browser shows this badge with every request. The server validates the badge without needing to remember the user's session.

**Business Reason:**
- **Scalability:** The server does not waste memory tracking idle users. This allows the system to support many users simultaneously without slowing down, even on modest hardware.
- **Seamless Across Devices:** The same token technology works perfectly whether the user is on a desktop computer or a factory floor tablet.
- **Secure Logout:** We implemented a "Terminate" feature that instantly invalidates the badge on the server and clears all traces of the session from the browser. This is critical for shared devices on the plant floor.

---

## 7. Decision 6: Using a Special Math Library for Money Calculations

**The Situation:**
Computers are naturally very good at binary math (0s and 1s), but they are surprisingly bad at decimal math (like 0.1 + 0.2). In standard computer math, 0.1 + 0.2 might equal 0.30000000000000004. Over millions of transactions, this tiny error compounds into significant financial discrepancies.

**Our Decision:**
We use a specialized software library called **`decimal.js`** for **every single financial calculation** in the system.

**Business Reason:**
- **Absolute Financial Accuracy:** This library performs math the same way a human accountant does. `0.1 + 0.2` will always equal exactly `0.3`.
- **Audit Confidence:** This decision eliminates the risk of "floating‑point errors" causing discrepancies between the system's reports and the official Peachtree ledger. It guarantees that our cost calculations are mathematically provable.
- **Protection Against "Ghost Losses":** Prevents small rounding errors from silently accumulating over millions of bottles, which could otherwise result in thousands of Birr in unexplained variances.

---

## 8. Decision 7: Keeping All Code in One Repository

**The Situation:**
We had to decide how to organize the source code for the Frontend (user interface) and the Backend (server). Some projects keep them in completely separate folders with separate version histories.

**Our Decision:**
We decided to keep both the Frontend and Backend code together in a **single, unified project folder** (called a "Monorepo").

**Business Reason:**
- **Simpler Coordination:** When a developer adds a new feature that requires changes to both the user interface and the server logic, they can do it all in one place, in one step. This reduces the risk of the two halves of the system becoming incompatible.
- **Easier Onboarding:** A new developer or IT support person only needs to download one repository to get the entire system running on their computer.
- **Consistent Versioning:** We always know that version 1.0 of the Frontend is designed to work perfectly with version 1.0 of the Backend, because they are tracked together.

---

## 9. Decision 8: Detailed Activity Logging for Audits

**The Situation:**
For internal controls and external audits, we need to know exactly **who** changed **what** and **when**. Standard system logs are often too technical and don't capture the full context of a business action (like changing a preform cost).

**Our Decision:**
We built a custom **Audit Logging Service**. It records every sensitive action (price changes, recipe updates, GL mappings) in a dedicated, secure database table. It stores the user's name, the exact time, and a complete "before and after" snapshot of the data.

**Business Reason:**
- **Complete Accountability:** If a product margin suddenly drops, management can instantly trace it back to a specific change made by a specific user.
- **Auditor‑Friendly Reporting:** The audit log can be easily exported to Excel or PDF, providing clear evidence of internal controls for external financial audits.
- **Non‑Repudiation:** The log is designed so that entries cannot be modified or deleted. This provides a permanent, trustworthy record of all system activity.

---

## 10. Decision 9: Graceful Error Handling Instead of Crashing

**The Situation:**
All software encounters unexpected problems—a Peachtree file might be formatted incorrectly, the database might be temporarily unreachable, or a user might enter an invalid number. A poorly designed system will simply "crash" or show a confusing technical error message.

**Our Decision:**
We implemented a system‑wide strategy for **Graceful Error Handling**. When an error occurs, the system catches it, logs the details for IT support, and displays a clean, user‑friendly message with a unique "Forensic ID" reference number.

**Business Reason:**
- **Professional User Experience:** Users are never confronted with scary, cryptic error codes. They see a clear message like, *"Unable to process the file. Please check the format. Reference ID: A7B3‑9921."*
- **Faster Problem Resolution:** The IT team can use the unique Forensic ID to instantly locate the exact error in the server logs, dramatically reducing troubleshooting time.
- **System Stability:** The application does not crash. If one small part of the dashboard fails to load (e.g., a chart), the rest of the screen remains functional.

---

## 11. Decision 10: Using a Modern Build Tool for Faster Development

**The Situation:**
Turning the raw source code written by developers into the final application that runs in a browser requires a "build tool." Older tools can be slow, meaning developers wait minutes every time they want to test a small change.

**Our Decision:**
We selected a modern build tool called **Vite** for the Frontend.

**Business Reason:**
- **Faster Development Cycles:** Vite provides near‑instant feedback to developers. A change is visible in the browser in under a second. This accelerates the entire development process and allows us to deliver features faster.
- **Optimized Final Product:** Vite produces a final application package that is smaller and loads faster than those produced by older tools. This directly contributes to the sub‑1.5‑second dashboard load time target.
- **Future‑Proof:** Vite is built on modern web standards, ensuring the application remains compatible with future browser updates.

---

## 12. Decision 11: Adding the Advanced Planning Module (Pillar 8)

**The Situation:**
The initial scope of the project (Pillars 1‑7) provided world‑class cost *visibility*. However, it did not provide automated *guidance* on how to run the plant more efficiently. The Plant Lead still had to manually guess the best batch sizes and production sequences.

**Our Decision:**
We expanded the scope to include **Pillar 8: Advanced Operations Research**. This module uses proven mathematical optimization techniques to prescribe the most profitable production schedule.

**Business Reason:**
- **Tangible Cost Savings:** The module is projected to save **over 6 million Birr annually** by reducing changeover downtime, preventing stockouts, and optimizing inventory levels.
- **Data‑Driven Decisions:** It replaces "gut feel" scheduling with mathematically optimal plans based on real cost data from the costing engine.
- **Strategic Advantage:** This capability is typically only found in enterprise software costing hundreds of thousands of dollars. It provides a significant competitive advantage in managing factory efficiency.

---

### ADR 012: Automated Anomaly Detection with Statistical Process Control

| Attribute | Value |
| :--- | :--- |
| **Status** | **Decided** |
| **Context** | Management requires early warning of process drift in Usage and Price Variance. Waiting for month‑end reports allows losses to accumulate before corrective action is taken. |
| **Decision** | Implement a Statistical Process Control (SPC) module that calculates rolling 6‑month control limits (mean ± 2σ) and scans each closed period for values exceeding warning (1.5σ), alert (2σ), or critical (3σ) thresholds. |
| **Justification** | 1. **Predictive Governance:** Shifts variance management from reactive to proactive. <br>2. **Industry Best Practice:** SPC is the gold standard for manufacturing quality control. <br>3. **Low Overhead:** Calculations run as a scheduled background job; dashboard widgets consume pre‑calculated data. |
| **Consequences** | - Adds two new tables: `spc_control_limits`, `spc_anomaly_log`. <br>- Requires monthly cron job execution. <br>- Introduces an acknowledgment workflow to prevent alert fatigue. |

### ADR 013: Budget vs. Actual Variance Module

| Attribute | Value |
| :--- | :--- |
| **Status** | **Decided** |
| **Context** | Management requires visibility into performance against the Annual Operating Plan (AOP). Standard vs. Actual variance shows operational efficiency but not strategic alignment. |
| **Decision** | Implement a Budget Management module with annual targets per SKU/cost pool. Calculate YTD budget variance using pro‑rated annual budget and display alongside operational variances. |
| **Justification** | 1. **Strategic Alignment:** Links daily operations to annual goals. <br>2. **Executive Clarity:** Provides a single "on track" metric. <br>3. **Low Complexity:** Simple pro‑rata calculation; no complex forecasting. |
| **Consequences** | - Adds `budget_targets` table. <br>- Finance Manager must input annual budgets (one‑time setup per fiscal year). |

### ADR 014: Automated Auditor's Report Generator

| Attribute | Value |
| :--- | :--- |
| **Status** | **Decided** |
| **Context** | External audits currently require manual compilation of reconciliation statements, audit trails, and cost reports, consuming 2‑3 days of Finance Manager time per audit. |
| **Decision** | Implement an automated "Audit Pack" generator using `pdfkit` on the backend. The PDF includes reconciliation, purity, SKU costs, and audit trail excerpt, with a cryptographic hash for tamper evidence. |
| **Justification** | 1. **Efficiency:** Reduces audit preparation from days to minutes. <br>2. **Credibility:** Demonstrates mature internal controls. <br>3. **Traceability:** Logs every generation with user and hash. |
| **Consequences** | - Adds `audit_pack_log` table. <br>- Requires `pdfkit` and `blob-stream` dependencies. <br>- PDFs stored on server; periodic cleanup recommended. |

### ADR 015: Executive Mobile Glance PWA

| Attribute | Value |
| :--- | :--- |
| **Status** | **Decided** |
| **Context** | CEO requires instant visibility of key metrics without navigating through full login. Native mobile apps are costly to maintain. |
| **Decision** | Enhance existing PWA with a dedicated `/glance` route, configured as the `start_url`. Leverage Periodic Background Sync API where supported to refresh data and trigger critical alerts. |
| **Justification** | 1. **Cost‑Effective:** No native development required. <br>2. **Immediate Value:** CEO gets at‑a‑glance KPIs. <br>3. **Progressive:** Falls back gracefully on unsupported browsers. |
| **Consequences** | - Requires HTTPS (already in place). <br>- Periodic sync is experimental; one‑shot sync serves as fallback. |

**End of Architecture Decision Records v1.0**