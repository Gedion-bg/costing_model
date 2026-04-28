# Glossary of Terms
## South Spring Suite v3.0 – Plain English Definitions

**Document ID:** GLOSS‑001  
**Version:** 1.0  
**Status:** Final – Reference for All Stakeholders  
**Primary Audience:** All Project Participants

---

## Purpose of This Glossary

This document provides clear, jargon‑free definitions for the key terms used in the South Spring Suite project documentation. Whether you are a CEO reviewing the dashboard, a Finance Manager closing the monthly books, a Plant Lead entering production data, or a new developer joining the team, this glossary will help you understand the language of the system.

Terms are listed alphabetically.

---

## A

### Absorption (Overhead Absorption)
The process of spreading indirect costs—like factory rent, electricity, and management salaries—across the products being manufactured. The South Spring Suite uses **Activity‑Based Costing** to allocate these costs based on actual machine run time rather than simply dividing by the number of bottles produced.

### Activity‑Based Costing (ABC)
A method of assigning overhead costs to products based on the actual activities that consume those resources. For example, electricity is allocated based on **machine minutes**, not simply on the number of bottles produced.

### Actual Cost
The real, verified cost incurred by the business, as recorded in Peachtree and confirmed by supplier invoices. The system compares **Actual Cost** against **Standard Cost** to calculate variances.

### ADR (Architecture Decision Record)
A short document that records a significant technical decision made during the design of the system. It explains *what* was decided, *why* it was decided, and *what the consequences* are. See `03_ADR_Index.md`.

### Allocation Driver
The measurable factor used to spread an overhead cost pool across different products. Examples include **machine minutes**, **changeover minutes**, and **distribution complexity**.

### API (Application Programming Interface)
A set of rules that allows one piece of software to talk to another. In the South Spring Suite, the **Frontend** (what the user sees) communicates with the **Backend** (the server) via a well‑defined API.

### Audit Trail
A permanent, unchangeable record of every significant action taken in the system. It records *who* did *what*, *when*, and the exact *before* and *after* values. This is essential for internal controls and external audits.

---

## B

### Backend
The "engine room" of the application. It runs on the server, handles all calculations, manages the database, and enforces security rules. Users never interact with the backend directly.

### Bill of Materials (BOM)
The exact recipe for manufacturing a single bottle. It lists every raw material required (preform, cap, label, glue, water, film) and the precise quantity needed, including the acceptable **waste factor**.

### BOM Manager
The part of the system (Pillar 3) where authorized users can view and update product recipes.

### BPH (Bottles Per Hour)
The rated speed of a production line for a specific bottle size. Used to calculate **machine minutes** and allocate labor and overhead costs.

### Break‑Even Price
The selling price at which the company makes exactly zero profit and zero loss on a bottle. It is equal to the **Total Landed Cost**. Also called the **Floor Price**.

---

## C

### C4 Model
A structured way of drawing diagrams that show the architecture of a software system at different levels of detail (Context, Container, Component, Code). Used in the System Architecture Document.

### Change Control Board (CCB)
A small group of senior stakeholders (CEO, Finance Manager, Lead Architect) responsible for reviewing and approving any changes to the system after it goes live. This prevents unauthorized or poorly considered modifications.

### Changeover
The process of stopping a production line, changing the molds and settings, and preparing to run a different bottle size. Changeovers consume time and incur a cost (lost production).

### Changeover Friction
The cost penalty associated with changing from one product to another. The system tracks this and uses it to optimize production sequences.

### Chart of Accounts (COA)
The official list of all account numbers used in the company's Peachtree General Ledger (e.g., 5110 for Raw Materials, 5210 for Wages).

### COA Mapping
The process of linking a specific Peachtree account number to one of the five internal cost pools (**DM, DL, FO, SD, ADMIN**). This tells the system how to classify each expense.

### Cold Spare
A backup server (or high‑performance laptop) kept in storage, ready to be activated if the main production server fails. Used to meet the **RTO** recovery target.

### Cost Autopsy
A detailed, line‑by‑line breakdown of the total cost of a single bottle, showing the contribution of Materials, Labor, Factory Overhead, Selling & Distribution, and Admin Overhead. Also called an **SKU Cost Card**.

### Costing Engine
The core mathematical module of the South Spring Suite. It contains all the formulas for calculating product costs and is validated against Excel audits.

### Crisis Mode
A toggle switch on the CEO dashboard that changes the screen layout to prioritize emergency information, such as liquidity status and suspense pool alerts.

---

## D

### Demand Forecast
A weekly projection of how many bottles of each size are expected to be sold. Used by **Pillar 8** to plan production.

### Direct Labour (DL)
The wages, overtime, and benefits paid to machine operators and other production staff who work directly on the bottling line.

### Direct Materials (DM)
The raw materials that physically become part of the finished product: preforms, caps, labels, shrink film, glue, and treated water.

### Disaster Recovery (DR)
The process of restoring the system to operation after a major failure, such as a server crash or fire.

### Distribution Complexity
A weighting factor used to allocate **Selling & Distribution** costs. A bottle delivered to a small retail shop absorbs more cost than a full pallet sent to a wholesaler.

### Dual‑Variance Engine
A 1% Expert Refinement that separates total cost variance into two parts: **Usage Variance** (efficiency of the factory floor) and **Price Variance** (effectiveness of purchasing). This provides clear accountability.

---

## E

### Economic Production Quantity (EPQ)
The mathematically optimal batch size that minimizes the combined cost of performing changeovers and holding inventory. Calculated by **Pillar 8**.

### ERP (Enterprise Resource Planning)
A category of business management software. Peachtree (Sage 50) is a simple ERP focused on accounting.

### ETB
Ethiopian Birr, the currency used throughout the system.

---

## F

### Factory Overhead (FO)
Indirect costs associated with running the production plant: electricity, water, machine maintenance, factory rent, and depreciation of production equipment.

### First Contentful Paint (FCP)
A performance metric that measures how long it takes for the first piece of content to appear on the screen when a user loads the dashboard. Target: < 1.5 seconds.

### Floor Price
See **Break‑Even Price**.

### Forensic ID
A unique reference number attached to every error message in the system. The IT team can use this ID to quickly locate the exact cause of a problem in the server logs.

### Forensic Ledger
The detailed data table on the dashboard showing all cost allocations for a selected period. It can be sorted, filtered, and exported for audit purposes.

### Frontend
The visual part of the application—the dashboard, buttons, sliders, and tables—that users see and interact with in their web browser.

### Fuzzy Header Indexer
A smart component of the Integration Port that can identify the correct columns in a Peachtree export file even if the column headers have been slightly renamed or reordered.

---

## G

### Gate (G0, G1, G2, G3, G4)
A formal checkpoint in the project schedule. Work cannot proceed to the next phase until the current gate's success criteria are met and the required stakeholders have signed off.

### General Ledger (GL)
The complete record of all financial transactions for a business. Peachtree is the system that maintains the General Ledger.

### GL Spend Coverage
A key performance metric: the percentage of total operating expenses from Peachtree that have been successfully mapped and allocated to products. Target: **100%** .

---

## H

### Hallucination (AI)
A term used in Artificial Intelligence to describe when a model generates false or nonsensical information. The South Spring Suite's AI features are designed to **eliminate** this risk by using template‑based text generation rather than generative AI.

### HashRouter
A technical technique used in the Frontend that allows the application to work perfectly on any basic web server without requiring complex configuration. You'll notice a `#` symbol in the browser address bar.

### Hot Melt Glue
The adhesive used to attach wrap‑around labels to the bottles. A high‑value consumable tracked precisely by the system.

---

## I

### Immutable
Cannot be changed or deleted. The **Audit Trail** is immutable, providing a permanent and trustworthy record.

### Integration Port (Pillar 7)
The module responsible for reading Peachtree export files, cleaning the data, matching account numbers to cost pools, and quarantining unmapped expenses.

### Inventory Holding Cost
The cost of storing finished goods in the warehouse, including rent, insurance, and the cost of having cash tied up in unsold inventory.

---

## J

### JWT (JSON Web Token)
A secure, digital "ID badge" that the server gives to a user's browser after they successfully log in. The browser shows this badge with every request to prove the user's identity.

---

## K

### KPI (Key Performance Indicator)
A measurable value that shows how effectively a company is achieving key business objectives. The dashboard displays KPIs such as gross margin percentage and variance amounts.

### Krones
A leading German manufacturer of bottling and packaging equipment. The plant's production lines are assumed to be Krones or similar high‑speed equipment.

---

## L

### Latency
The time delay between a user's action (e.g., moving a slider) and the system's response (e.g., the chart updating). Target for simulations: < 200 milliseconds.

### Lead Architect
The senior technical role responsible for the overall design and integrity of the system.

### Liquid Glass
The name for the visual design style of the South Spring Suite: a dark navy background with frosted, semi‑transparent panels and high‑contrast color accents.

---

## M

### Machine Minutes
A measure of how long a production line is occupied to produce a specific quantity of bottles. Used as the primary **allocation driver** for Direct Labour and Factory Overhead.

### Margin
The percentage of the selling price that remains as profit after all costs are deducted.

### Master Data Hub (Pillar 2)
The central library of all static and semi‑static information: raw material costs, labor rates, machine speeds, and exchange rates.

### Material Shock Simulator (Pillar 6)
An interactive tool that allows the CEO to instantly see the impact of a change in raw material prices (e.g., a 25% increase in PET resin) on the profitability of all products.

### Methodology Covenant (Pillar 4)
The hardcoded rules that govern how overhead costs are allocated. This ensures consistency and prevents "formula drift."

### MRP (Material Requirements Planning)
The process of calculating what raw materials are needed, in what quantities, and by what date to support the production schedule. **Pillar 8** automates this.

### MySQL
The world‑class, open‑source relational database used to store all the South Spring Suite's data.

---

## N

### NAS (Network Attached Storage)
A dedicated file storage device connected to the local network. Used to store the system's automated backups.

### Natural Language Generation (NLG)
The technology used to create the **AI Executive Summary**. It converts structured data (like margin percentages) into plain‑English sentences using pre‑defined templates.

### Newsvendor Model
A mathematical formula used to calculate the optimal amount of **Safety Stock** to hold, balancing the cost of holding inventory against the risk of a stockout.

### Node.js
The technology used to build the **Backend** server. It is known for being fast and efficient at handling many tasks simultaneously.

### Nginx
The web server software that handles incoming requests from users' browsers and routes them to the correct place (either the Frontend files or the Backend API).

---

## O

### On‑Premises (On‑Prem)
A deployment model where the software is installed and runs on computers located physically within the company's own facility (the plant server room), rather than in a remote cloud data center.

### OpenAPI Specification
A standard, machine‑readable document that describes every API endpoint, its expected inputs, and its outputs. It serves as the contract between the Frontend and Backend teams.

### Orphan Account
A Peachtree expense account that the system cannot automatically map to a cost pool. These accounts are placed in the **Suspense Pool** for manual review.

---

## P

### p95 Latency
A performance metric: 95% of all API requests must complete faster than this time. Target: < 200ms.

### Peachtree (Sage 50)
The accounting software currently used by the company to manage its General Ledger.

### PET Resin
Polyethylene Terephthalate, the raw plastic material used to manufacture preforms. Its price is volatile and indexed to global commodity markets.

### Pillar
One of the eight core functional modules of the South Spring Suite. The modular design makes the system easier to understand, build, and maintain.

### Pillar 8
The **Advanced Operations Research** module. It prescribes the optimal production schedule, batch sizes, safety stock levels, and material orders.

### PRD (Product Requirements Document)
The "Constitutional Law" of the system. It defines all features, business rules, and success criteria. See `01_PRD_Hybrid_v3.0.md`.

### Preform
A small, test‑tube‑shaped piece of PET plastic that is heated and blown into the shape of a bottle.

### Price Variance
The part of a cost overrun caused by paying a different price for a raw material than the **Standard Cost**. This is the responsibility of the Purchasing department.

### Production Wheel
The optimized weekly production schedule generated by **Pillar 8**, showing the exact sequence, batch sizes, and start/end times for each product.

### Purity Breach Alert
A warning triggered when the system detects a variance greater than 1% between theoretical overhead allocations and actual GL expenses. It signals that costs may not be fully accounted for.

---

## Q

### QA (Quality Assurance)
The process of testing the software to ensure it meets requirements and is free of defects.

---

## R

### RBAC (Role‑Based Access Control)
A security model where permissions are assigned based on a user's job role (CEO, Finance, Plant, Auditor). This ensures users can only see and do what is necessary for their job.

### Reconciliation
The process of matching and verifying that two sets of records (e.g., the system's cost allocations and the Peachtree GL balances) are in agreement.

### Recovery Point Objective (RPO)
The maximum acceptable amount of data loss measured in time. In a disaster, the system can be restored to a state no older than **15 minutes**.

### Recovery Time Objective (RTO)
The maximum acceptable amount of time to restore the system after a disaster. Target: **4 hours**.

### Refresh Token
A long‑lived credential stored securely in a browser cookie that allows a user to obtain a new **Access Token** without re‑entering their password.

### REST API
A standard architectural style for building web APIs. The South Spring Suite API follows REST conventions.

---

## S

### SAD (System Architecture Document)
The technical blueprint for the system, describing its components, how they interact, and the key design decisions. See `02_SAD_Sovereign_Hybrid.md`.

### Safety Stock
Extra inventory held in the warehouse to protect against unexpected demand spikes or supply delays. Calculated by **Pillar 8**.

### SDLC (Software Development Life Cycle)
The entire process of planning, designing, building, testing, and deploying a software system.

### Selling & Distribution (SD)
Costs associated with getting finished goods to customers: freight, truck fuel, sales commissions, and marketing.

### Service Level
The probability of not running out of stock during a replenishment cycle. The system targets a **98% service level**.

### SIMS (Sovereign Integrated Master Schedule)
The detailed 22‑week project plan with embedded buffer weeks and formal validation gates.

### SKU (Stock Keeping Unit)
A unique identifier for each distinct product. The plant produces four SKUs: 2.0L, 1.2L, 0.6L, and 0.35L.

### Standard Cost
The budgeted or expected cost of a raw material or activity, as defined in the **Master Data Hub**. Used as the benchmark for calculating variances.

### State Machine
A formal way of defining the different statuses an item can have (e.g., Draft, Approved, Executing) and the rules for moving from one status to another.

### Suspense Pool
A quarantine area within the system where Peachtree expenses are held if they cannot be automatically mapped to a cost pool. The Finance Manager must manually resolve these items.

### systemd
The system and service manager used by Ubuntu Linux to start, stop, and monitor background services like the South Spring API and the backup timer.

---

## T

### Terminate Protocol
The secure logout sequence that clears all session data from the browser and invalidates the user's access token, ensuring no traces of sensitive data are left behind.

### Theoretical Cost
The cost of a product calculated using the **Standard Costs** and **Waste Factors** defined in the BOM. It represents what the product *should* cost in a perfect world.

### Total Landed Cost
The complete, all‑in cost of a single bottle, including all five cost pillars: **DM, DL, FO, SD, and ADMIN**.

### TSP (Traveling Salesman Problem)
A classic mathematical optimization problem. In Pillar 8, it is used to find the optimal sequence of products that minimizes total changeover time.

---

## U

### UAT (User Acceptance Testing)
The final phase of testing where actual users (CEO, Finance Manager, Plant Lead) validate the system using real company data before it goes live.

### Ubuntu
A popular, free, and stable Linux operating system used to run the South Spring Suite server.

### UPS (Uninterruptible Power Supply)
A battery backup unit that provides temporary power to the server during a mains outage, allowing it to shut down gracefully.

### Usage Variance
The part of a cost overrun caused by using *more* raw materials than the BOM recipe specified. This is the responsibility of the Plant Lead and indicates factory floor inefficiency.

---

## V

### Variance
The difference between a planned, budgeted, or standard amount and the actual amount. The system tracks both **Usage Variance** and **Price Variance**.

### Volatility Slider
The interactive slider on the CEO dashboard used to simulate material price shocks.

---

## W

### Wash Cycle
The process within the **Integration Port** that cleans raw data from Peachtree exports—removing invisible characters, converting accounting‑style negatives `(500.00)` to `-500.00`, and ensuring numbers are formatted correctly.

### Waste Factor (Wastage Buffer)
The acceptable percentage of raw material loss built into the BOM recipe (e.g., 2.0% for preforms). This accounts for normal, unavoidable scrap.

### Winston
A logging library used by the Backend to record events, errors, and audit information to files on the server.

### Workbox
A library used to add **Offline Capability** to the Frontend, allowing the Plant Lead to enter data even without a Wi‑Fi connection.

---

## Z

### Zero‑Config Deployment
The design goal that the system can be installed on a fresh server with minimal manual configuration, using automated scripts. This reduces deployment time and IT complexity.

---

**End of Glossary v1.0**