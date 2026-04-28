Here is the **fully updated System Architecture Document (SAD)** incorporating all elite enhancements—**SPC Anomaly Detection**, **Budget vs. Actual Module**, **Automated Auditor's Report Generator**, and **Executive Mobile Glance Widget**—while maintaining the business‑friendly, jargon‑free tone of the original.

This document is ready to be copied and saved as `docs/02_SAD_Sovereign_Hybrid.md`.

---

# System Architecture Document (SAD)
## South Spring Suite v3.0 – The Technical Blueprint

**Document ID:** SAD‑SS‑001‑HYBRID  
**Version:** 1.2 *(Updated with Budget, Audit Pack, and Glance Widget)*  
**Status:** Approved for Gate G0  
**Primary Audience:** Executive Leadership, Finance, Plant Management, IT Support

---

## Table of Contents

1. [Executive Summary](#1-executive-summary)
2. [The Big Picture: How the System Is Put Together](#2-the-big-picture-how-the-system-is-put-together)
3. [The Three Main Parts of the System](#3-the-three-main-parts-of-the-system)
4. [How Information Travels Through the System](#4-how-information-travels-through-the-system)
5. [Where the System Lives (Deployment)](#5-where-the-system-lives-deployment)
6. [Security: Who Can See and Do What](#6-security-who-can-see-and-do-what)
7. [Performance and Reliability](#7-performance-and-reliability)
8. [Key Design Decisions (Why We Built It This Way)](#8-key-design-decisions-why-we-built-it-this-way)
9. [Room for Future Growth](#9-room-for-future-growth)

---

## 1. Executive Summary

This document describes the **technical blueprint** for the South Spring Suite v3.0. Think of it as the architectural drawings for a building. While the PRD describes *what rooms we need* (dashboard, cost calculator, Peachtree connection), this SAD describes *how the building is constructed*—where the plumbing goes, how the electricity flows, and what materials we are using to ensure the building is strong, secure, and easy to maintain.

**The core promise of this architecture is simple:**

> The system will be **fast**, **reliable**, **secure**, and capable of running on a **single computer in the plant's server room** without requiring a constant internet connection.

This document explains, in plain English, how we will deliver on that promise.

---

## 2. The Big Picture: How the System Is Put Together

The South Spring Suite is built using a modern but proven approach called a **"Client‑Server"** model. This is the same model used by websites like online banking or email.

- **The Client:** This is what the user sees and touches. It is a web application that runs in a browser (Chrome, Edge, Safari) on a desktop computer, laptop, or tablet. We often call this the **"Frontend."**
- **The Server:** This is the engine room. It is a separate program that runs on a computer in the plant's server room. It handles all the heavy calculations, stores all the data, and manages security. We often call this the **"Backend."**

**Why separate them?** This separation provides three major business benefits:

1. **Security:** The sensitive financial data and calculation logic live only on the secure server. The user's device never stores a copy of the entire database.
2. **Performance:** The server does the complex math (like calculating overhead absorption) and only sends the results to the user's screen. This makes the application feel fast, even on an older tablet.
3. **Maintainability:** We can update the "engine room" (server) without needing to reinstall software on every user's computer. The browser automatically gets the latest version of the "client" whenever they log in.

---

## 3. The Three Main Parts of the System

The system is composed of three distinct layers, each with a specific job.

### 3.1 The User Interface (The "Frontend")

This is the visual part of the application—the dashboard, the buttons, the sliders, and the tables.

| Feature | Description | Business Benefit |
| :--- | :--- | :--- |
| **Technology** | Built with a modern web framework called **React**. | Ensures a smooth, responsive experience that feels like a desktop application, not a clunky old website. |
| **Device Support** | Works on desktop computers (large screen) and tablets (mobile screen). | The CEO can use the full dashboard in the office; the Plant Lead can enter data on a tablet while walking the factory floor. |
| **Offline Capability** | The tablet can still record data even if the Wi‑Fi drops temporarily. The data is saved locally and automatically sent to the server when the connection returns. | Prevents data loss and production delays caused by network issues on the plant floor. |
| **Visual Design** | Uses a clean "Liquid Glass" style with high contrast and clear color coding (Green = Good, Red = Problem). | Reduces eye strain and makes critical information instantly recognizable, even from a distance. |
| **Mobile Glance Widget** | A special lightweight screen (`/glance`) that can be installed on a phone's home screen like a native app. | The CEO can see the top three KPIs (Portfolio Margin, Biggest Mover, Crisis Alert) in under 10 seconds without even logging in. |

### 3.2 The Application Server (The "Backend")

This is the invisible workhorse. It runs on a computer in the server room and does all the heavy lifting.

| Feature | Description | Business Benefit |
| :--- | :--- | :--- |
| **Technology** | Built with **Node.js**, a fast and efficient platform for handling many tasks at once (like processing a large Peachtree file while simultaneously responding to the CEO's dashboard). | The system remains responsive even when the Finance Manager is importing a large file. |
| **The Calculation Engine** | This is the "brain" that contains the exact mathematical formulas approved in the PRD. | **Crucial:** This ensures that the cost of a bottle is calculated the *exact same way* every single time. There is no risk of someone accidentally changing a formula in a hidden spreadsheet cell. |
| **The Integration Port** | A specialized tool that reads the exported files from Peachtree, cleans up the data, and automatically matches expenses to our internal cost categories. | Eliminates hours of manual data entry and reduces the risk of human error in allocating expenses. |
| **The SPC Anomaly Detection Engine** | A background service that monitors the company's cost variances (Usage and Price) using statistical process control—the same method used in high‑end manufacturing to detect quality issues early. | **Predictive Oversight.** Instead of discovering a cost overrun at month‑end, the system alerts management the moment a variance exceeds its normal, expected range. This allows for corrective action *before* significant money is lost. |
| **The Budget Engine** | A service that compares year‑to‑date (YTD) actual costs against the Annual Operating Plan (AOP) budget entered by the Finance Manager. | **Strategic Alignment.** The CEO can see at a glance whether the plant is on track to meet annual profit targets, closing the loop between planning and execution. |
| **The Audit Pack Generator** | A one‑click report builder that compiles all necessary audit evidence—reconciliation statements, purity checks, SKU costs, and audit trail excerpts—into a single, cryptographically signed PDF. | **Audit Efficiency.** Reduces external audit preparation time from days to hours and demonstrates world‑class internal controls. |

### 3.3 The Database (The "Filing Cabinet")

This is where every piece of information is stored permanently and securely.

| Feature | Description | Business Benefit |
| :--- | :--- | :--- |
| **Technology** | Uses **MySQL**, a world‑class, industry‑standard database used by millions of businesses (including Facebook and YouTube). | It is extremely reliable, fast, and has built‑in protections against data corruption. |
| **Data Integrity** | The database is configured with strict rules. For example, it is impossible to delete a raw material from the system if it is currently being used in a bottle recipe. | Prevents accidental data loss that could break the cost calculations. |
| **Audit Trail** | A special table permanently records every change made to sensitive data (like a price or a recipe). It stores *who* made the change, *when*, and the *exact value before and after*. | Provides complete transparency and accountability. Essential for internal controls and external audits. |
| **Precision** | All money values are stored with a special "decimal" format that eliminates computer rounding errors. | Guarantees that 0.10 + 0.20 always equals exactly 0.30, preventing "phantom" losses over millions of bottles. |

---

## 4. How Information Travels Through the System

Let's follow common business scenarios to see how the pieces interact.

### Scenario A: The CEO Checks the Morning Dashboard

1. The CEO opens a browser and goes to the South Spring Suite address.
2. The User Interface (Frontend) sends a request to the Server (Backend): *"Give me the latest margin data for all products."*
3. The Server queries the Database: *"What are the current costs and volumes?"*
4. The Server runs the **Calculation Engine** to compute the latest margins based on real‑time data.
5. The Server sends only the final numbers back to the CEO's browser.
6. The User Interface displays the numbers in the KPI cards.

**Total Time:** Less than 1.5 seconds.

### Scenario B: The Finance Manager Uploads the Monthly Peachtree File

1. The Finance Manager navigates to the "Integration Port" screen and selects the March 2026 Excel file.
2. The Frontend sends the file to the Server.
3. The Server's **Integration Port** reads the file, cleans the data, and matches account numbers to cost categories.
4. The Server saves the mapped expenses to the Database.
5. Any expense it couldn't match is placed in the **Suspense Pool** and flagged for manual review.
6. The Server sends a confirmation back: *"File processed. 3 accounts need your attention."*

### Scenario C: The Plant Lead Enters Production Data on a Tablet

1. The Plant Lead taps the "Plant" tab and enters that they produced 10,000 bottles of 2.0L and used 10,350 preforms.
2. If Wi‑Fi is available, the Frontend sends this data to the Server immediately. The Server saves it to the **Production Log** table.
3. If Wi‑Fi is **not** available, the Frontend saves the data securely on the tablet itself. The moment the tablet reconnects to the network, it silently sends the saved data to the Server.
4. The Server runs a **Variance Check**: *"Expected 10,200 preforms (2% waste). Actual 10,350. Flag this for the Plant Manager."*

### Scenario D: The System Detects an Unexplained Cost Drift (SPC Anomaly)

1. Every month, after the Finance Manager closes the books, a scheduled background job wakes up.
2. This **SPC Engine** looks at the last six months of variance data (both Usage and Price) for each product.
3. It calculates a "normal" range—what statisticians call a control limit.
4. If this month's variance is far outside that normal range (for example, the waste on 0.6L bottles is suddenly much higher than usual), the system immediately logs an **Anomaly Alert**.
5. The next morning, when the CEO and Finance Manager open their dashboards, they see a prominent notification: *"⚠️ Critical: 0.6L Usage Variance is 3.2 standard deviations above normal. Investigate the blow‑molder."*
6. Management can acknowledge the alert and add notes. This creates a permanent record that the issue was reviewed.

### Scenario E: The CEO Reviews Budget Performance

1. The CEO opens the dashboard and sees the **Budget Variance Card** in the right column.
2. The Server has already calculated YTD actuals from `cost_allocations` and compared them against the pro‑rated annual budget stored in `budget_targets`.
3. The card shows that total costs are 2.3% under budget (favorable), but 0.6L volume is 5% below target.
4. The CEO can immediately see that while cost control is good, sales of 0.6L need attention.

### Scenario F: The Finance Manager Prepares for an External Audit

1. The auditor requests a complete reconciliation package for Q1 2026.
2. The Finance Manager navigates to the **Audit Pack** screen, selects the period, and clicks **"Generate Audit Pack."**
3. The **Audit Pack Generator** queries the database for all relevant data, assembles a professional PDF with a cover letter, reconciliation statement, and audit trail excerpt, and calculates a SHA‑256 cryptographic hash.
4. The Finance Manager downloads the PDF and emails it to the auditor. The entire process takes under two minutes.

### Scenario G: The CEO Uses the Mobile Glance Widget

1. The CEO installs the South Spring Suite PWA on their phone's home screen.
2. Tapping the icon opens the **Glance** view (`/glance`)—a lightweight screen showing Portfolio Margin, Biggest Mover, and any Crisis Alerts.
3. Even if the CEO hasn't opened the app in days, the **Background Sync** service has been quietly refreshing this data in the background.
4. If a critical anomaly is detected, a push notification appears on the CEO's lock screen: *"South Spring Alert: Critical anomaly detected. Tap to review."*
5. Tapping the notification opens the full dashboard.

---

## 5. Where the System Lives (Deployment)

The entire system is designed to run on a **single, dedicated computer** located in the plant's server room. This is often called an **"On‑Premises"** deployment.

| Deployment Choice | Description | Business Rationale |
| :--- | :--- | :--- |
| **Single On‑Premises Server** | All three parts (Database, Server, and the files for the User Interface) are installed on one physical or virtual machine. | **Independence:** The system does not rely on a cloud provider or a stable internet connection. The factory can lose internet access, and the internal costing system continues to function perfectly. |
| **Operating System** | The server runs **Ubuntu**, a free, stable, and secure operating system widely used in business environments. | No licensing fees. Well‑documented and easy for IT staff to support. |
| **Backup Strategy** | The database is automatically backed up **every 15 minutes** to a separate Network Attached Storage (NAS) device. | If the main server fails, we can restore the system to a backup server with **at most 15 minutes of lost data**. |
| **Recovery Time** | A documented "Survival Runbook" and automated scripts allow IT staff to rebuild the system on a new server in **under 4 hours**. | Minimizes factory downtime in the event of a major hardware failure. |

---

## 6. Security: Who Can See and Do What

Security is built into the core of the architecture, not added as an afterthought.

| Security Layer | How It Works | Business Protection |
| :--- | :--- | :--- |
| **Login with Timeout** | Users must log in with a username and password. The system automatically logs them out after a period of inactivity. | Prevents unauthorized access if someone walks away from their computer. |
| **Role‑Based Access** | The system checks the user's role (CEO, Finance, Plant) before allowing any action. | A Plant Lead cannot accidentally (or intentionally) change a selling price. A Finance Manager cannot alter a production recipe. |
| **Data Encryption** | All communication between the user's browser and the server is scrambled using industry‑standard encryption (the same "padlock" icon used by banks). | Prevents anyone on the local network from "eavesdropping" on sensitive financial data. |
| **Immutable Audit Log** | All changes to critical data are recorded in a log that **cannot be edited or deleted**. | Provides a forensic trail for auditors and management. Answers the question: *"Who changed the preform cost last Tuesday?"* |

---

## 7. Performance and Reliability

The system is designed to meet specific, measurable performance targets.

| Target | Description | Why It Matters |
| :--- | :--- | :--- |
| **Dashboard Load Time** | The main screen appears fully loaded in **less than 1.5 seconds**. | Keeps executives focused on decision‑making, not waiting for a spinning wheel. |
| **Simulation Speed** | Moving the "Material Shock" slider updates all margins in **less than 200 milliseconds** (1/5th of a second). | Creates a "real‑time" feel. The CEO can see the immediate impact of a price change, making strategic planning fluid and intuitive. |
| **File Import Speed** | A large Peachtree file processes in **under 10 seconds**. | The Finance Manager is not kept waiting during the monthly close process. |
| **Audit Pack Generation** | A full audit pack PDF is generated in **under 30 seconds**. | Auditors receive requested documentation almost instantly. |
| **Mobile Glance Load** | The lightweight `/glance` screen loads in **under 800 milliseconds**. | The CEO gets critical information even on a slow mobile connection. |
| **Data Recovery Point (RPO)** | In a disaster, we lose **at most 15 minutes** of data entry. | Protects a full shift's worth of production logs. |
| **Data Recovery Time (RTO)** | In a disaster, the system is back online within **4 hours**. | The factory's costing operations are not crippled for an entire day by a server failure. |

---

## 8. Key Design Decisions (Why We Built It This Way)

Here are the most important "architectural choices" we made, explained in business terms.

| Decision | What We Chose | Why We Chose It (Business Justification) |
| :--- | :--- | :--- |
| **Math Location** | The heavy cost calculations run on the **Server**, not in the user's browser. | **Consistency and Security.** We ensure that everyone sees the exact same margin because the math is done in one central, controlled place. We also keep the complex formulas hidden and protected. |
| **Data Storage** | We use a traditional **Relational Database** (MySQL) instead of a modern "NoSQL" database. | **Accuracy and Trust.** Financial data has strict relationships (e.g., a bottle *must* have a recipe). A relational database enforces these rules, preventing "orphaned" data that could corrupt a report. |
| **Deployment** | We deploy directly on a **Physical or Virtual Server** without using complex "Container" tools like Docker. | **Simplicity for Plant IT.** The IT staff at the plant can manage and restart the system using simple, standard commands. This reduces the learning curve and operational risk. |
| **Frontend Routing** | We use a special technique called "Hash Routing" for the web address. | **Zero Configuration.** The system works perfectly on any basic web server without requiring the IT staff to configure complex URL rewriting rules. |
| **Anomaly Detection** | We implemented a **Statistical Process Control (SPC) Engine** that runs automatically after each monthly close. | **Predictive Governance.** It shifts the company from reacting to bad news at month‑end to proactively investigating unusual cost patterns *before* they become major losses. |
| **Budget Tracking** | We store annual budget targets in a dedicated table and calculate YTD variance pro‑rata. | **Strategic Alignment.** Simple to implement, yet powerful for executive oversight. No complex forecasting required. |
| **Audit Pack** | We generate PDFs on the server using `pdfkit` and sign them with a SHA‑256 hash. | **Trust and Efficiency.** Auditors receive tamper‑evident, comprehensive documentation in minutes, not days. |
| **Mobile Glance** | We leverage the existing PWA infrastructure with a dedicated lightweight route (`/glance`). | **Cost‑Effective.** No native mobile app development required. The CEO gets instant KPIs without additional licensing or maintenance. |

---

## 9. Room for Future Growth

This architecture is designed to scale with the business.

| Future Possibility | How the Current Design Supports It |
| :--- | :--- |
| **Adding New Products (e.g., 5L bottle, flavored water)** | Simply requires adding a new row to the "Product Master" table and defining its recipe. No coding changes are required. |
| **Adding a Second Production Line** | The system tracks costs by "Machine Minutes." A second line would simply be a new source of machine minutes, which the existing allocation logic can handle. |
| **Connecting to a Different Accounting System (not Peachtree)** | The "Integration Port" is designed to be modular. We can build a new "adapter" to read files from Sage, QuickBooks, or any other system without changing the core costing engine. |
| **Expanding SPC to Real‑Time Monitoring** | The current SPC engine runs monthly. The architecture can be extended to monitor daily production logs, providing even earlier warnings of process drift. |
| **Multi‑Plant Aggregation** | Adding a `plant_id` to all core tables would allow the system to consolidate data from multiple factory locations, enabling plant‑vs‑plant benchmarking. |
| **Adding AI‑Powered Forecasting** | The system already stores years of historical cost and production data. This data can be used in a future phase to train an AI model to predict PET resin prices or suggest optimal production schedules. |

---

**End of System Architecture Document v1.2**