# AI & Predictive Intelligence Feasibility Report
## South Spring Suite v3.0 – Phase 4 (Optional Enhancements)

**Document ID:** AI‑FEAS‑001  
**Version:** 1.0  
**Status:** For Executive Review and Decision  
**Primary Audience:** Executive Leadership, Finance, Plant Management

---

## Table of Contents

1. [Executive Summary](#1-executive-summary)
2. [What We Evaluated](#2-what-we-evaluated)
3. [Enhancement 1: PET Resin Price Forecasting](#3-enhancement-1-pet-resin-price-forecasting)
4. [Enhancement 2: Automated Daily Executive Summary](#4-enhancement-2-automated-daily-executive-summary)
5. [Technical Feasibility Assessment](#5-technical-feasibility-assessment)
6. [Resource Requirements and Timeline](#6-resource-requirements-and-timeline)
7. [Risks and How We Mitigate Them](#7-risks-and-how-we-mitigate-them)
8. [Recommendations and Next Steps](#8-recommendations-and-next-steps)
9. [Formal Decision Sign‑Off](#9-formal-decision-sign-off)

---

## 1. Executive Summary

The South Spring Suite v3.0 already provides management with **accurate, real‑time visibility** into product costs and factory efficiency. This document evaluates two optional "Phase 4" enhancements that would add a layer of **predictive intelligence** to the system.

| Enhancement | What It Does (Plain English) | Feasibility | Recommendation |
| :--- | :--- | :--- | :--- |
| **1. PET Resin Price Forecasting** | Uses historical price data to predict where PET resin prices are headed over the next 30 days. | **Feasible with investment** | Defer until 12+ months of internal price data is available. |
| **2. Automated Daily Executive Summary** | Generates a short, plain‑English paragraph on the CEO dashboard summarizing the day's key margin movements and suggesting areas for review. | **Highly feasible now** | **Approve for immediate implementation.** Low cost, low risk, high value. |

**Bottom Line:** The automated executive summary can be added to the system with minimal effort and provides immediate value by reducing "data fatigue." The more complex price forecasting should be revisited in 6‑12 months once we have accumulated sufficient historical data.

---

## 2. What We Evaluated

The core South Spring Suite tells management **what happened** (e.g., "The 0.6L margin dropped 2% last week"). The Phase 4 enhancements aim to tell management **what might happen next** and **what they should focus on**.

We evaluated two specific capabilities:

1. **Predicting PET resin prices.** This would help the CEO anticipate cost increases before they hit the P&L.
2. **Generating a daily "Bottom Line" summary.** This would save the CEO time by highlighting the most important information without needing to study charts and tables.

This report assesses whether these capabilities are technically realistic, what they would cost, and whether they are worth pursuing now.

---

## 3. Enhancement 1: PET Resin Price Forecasting

### 3.1 What It Would Do

The system would analyze **historical PET resin prices** (from Platts, a supplier index, or manual entry) and provide a **30‑day forward‑looking estimate** with a confidence range.

**Example Output on the CEO Dashboard:**
> *"PET Resin Forecast (Next 30 Days): Expected price **92–98 ETB/kg**. Current price is **95 ETB/kg**. Stable outlook."*

### 3.2 How It Would Work (Simplified)

The system would use a well‑established statistical technique called **"Time‑Series Forecasting."** This is the same method used by economists to predict GDP growth or by retailers to predict holiday sales. It looks for patterns in past data (trends, seasonal cycles) and projects them forward.

**Important Note:** This is **not** a "black box" AI that makes wild guesses. It is a transparent, mathematical model. The system would always show a **confidence range** (e.g., "92–98 ETB/kg") to communicate the level of uncertainty.

### 3.3 Key Requirement: Historical Data

For this type of forecasting to be reliable, we need **at least 36 months (3 years) of monthly price data**. Currently, the company does not systematically store this data in a digital format.

### 3.4 Business Value

If accurate, a price forecast would allow the CEO to:
- **Negotiate contracts proactively:** Lock in prices with suppliers before an anticipated spike.
- **Adjust selling prices preemptively:** Avoid selling forward at a loss when resin costs are expected to rise.
- **Plan cash flow:** Anticipate higher material costs in upcoming months.

### 3.5 Feasibility Verdict

| Criterion | Assessment |
| :--- | :--- |
| **Technical Feasibility** | **Yes.** The required statistical methods are mature and well‑understood. |
| **Data Availability** | **No.** We currently lack the 36+ months of historical data required. |
| **Ongoing Maintenance** | A data scientist would need to review and refresh the model quarterly. |

**Conclusion: Feasible, but deferred.** We recommend delaying this enhancement until we have accumulated sufficient internal price data (approximately 12‑18 months from now).

---

## 4. Enhancement 2: Automated Daily Executive Summary

### 4.1 What It Would Do

The system would generate a short, plain‑English paragraph each day summarizing the most important margin movements and flagging items that need attention. This text would appear directly on the CEO's main dashboard.

**Example Output:**
> *"Portfolio margins are stable at 21.5%. The 0.6L margin declined 1.8% due to higher film costs. Consider reviewing the bundling machine calibration. No other significant variances detected."*

### 4.2 How It Would Work (Simplified)

This enhancement **does not use complex AI**. It uses a simple, safe technique called **"Template‑Based Natural Language Generation."**

Think of it as a sophisticated "Mail Merge." The system has a library of pre‑written sentence templates. It checks the latest margin data, selects the appropriate template, and fills in the blanks with real numbers.

**Example Template:**
> *"[SKU Name] margin [increased/decreased] by [Percentage]% due to [Primary Driver]."*

### 4.3 Why This Approach Is Safe

Because the text is generated from pre‑approved templates, the system **cannot "hallucinate" or invent false information**. Every number in the summary is pulled directly from the trusted Costing Engine. This guarantees that the executive summary is **100% factually accurate** and audit‑ready.

### 4.4 Business Value

- **Reduces "Data Fatigue":** The CEO gets the key insight in 15 seconds instead of spending 5 minutes analyzing charts.
- **Highlights Hidden Problems:** The summary automatically surfaces the "biggest mover," ensuring that small but important changes don't get overlooked.
- **Consistent Communication:** Provides a standardized, objective daily briefing.

### 4.5 Feasibility Verdict

| Criterion | Assessment |
| :--- | :--- |
| **Technical Feasibility** | **Yes.** The template‑based approach is simple to implement. |
| **Data Availability** | **Yes.** All required data already exists in the system. |
| **Ongoing Maintenance** | Minimal. New templates can be added as needed. |
| **Risk** | **Very Low.** No generative AI is used; no hallucination risk. |

**Conclusion: Highly feasible. Recommended for immediate approval.**

---

## 5. Technical Feasibility Assessment

The table below summarizes the technical assessment of both enhancements.

| Aspect | PET Resin Forecasting | Automated Executive Summary |
| :--- | :--- | :--- |
| **Core Technology** | Statistical Time‑Series Model (ARIMA) | Template‑Based Text Generation |
| **Data Required** | 36+ months of historical resin prices | Current margins, costs, and variances (already in system) |
| **Integration Effort** | Requires a new Python service and ongoing data scientist support | Minimal; can be built directly into the existing Node.js backend |
| **Hallucination Risk** | Low (model outputs confidence intervals) | **Zero** (no generative AI) |
| **Go‑Live Timeline** | 3‑4 months (including data collection) | 2‑3 weeks |

---

## 6. Resource Requirements and Timeline

### Option A: Implement Both Enhancements (Not Recommended Now)

| Resource | Commitment | Notes |
| :--- | :--- | :--- |
| **Data Scientist (Contract)** | 0.5 FTE for 3 months | To build and validate the forecasting model. |
| **Backend Developer** | 0.2 FTE for 1 month | To integrate both features. |
| **Total Timeline** | 3‑4 months | |

### Option B: Implement Executive Summary Only (Recommended)

| Resource | Commitment | Notes |
| :--- | :--- | :--- |
| **Backend Developer** | 0.2 FTE for 2‑3 weeks | Can be done by the existing development team. |
| **Total Timeline** | 2‑3 weeks | Can be scheduled immediately after Gate G4. |

---

## 7. Risks and How We Mitigate Them

| Risk | Mitigation Strategy |
| :--- | :--- |
| **Forecast is inaccurate and leads to poor decisions.** | The system will always display a **confidence range** (e.g., "92‑98 ETB/kg") and a clear disclaimer: *"Forecasts are estimates, not guarantees."* The model is only advisory. |
| **Executive Summary misses an important nuance.** | The summary is designed to **highlight**, not replace, detailed analysis. The CEO can always click through to see the full forensic data. |
| **Users over‑rely on the AI summary.** | The summary is clearly labeled as **"Read‑Only Automated Insight."** It does not execute any actions. |
| **Data privacy concerns.** | **No data is sent to external AI services** (like ChatGPT or Google). All processing happens on the plant's own server. |

---

## 8. Recommendations and Next Steps

Based on the analysis in this report, we recommend the following:

### Immediate Action (Approve)

**Proceed with Enhancement 2: Automated Daily Executive Summary.**

- **Rationale:** This is a low‑cost, low‑risk, high‑value feature. It leverages data already in the system and can be delivered quickly.
- **Implementation Timing:** Schedule for the first month after the core system goes live (post‑Gate G4).

### Deferred Action (Re‑evaluate in 12 Months)

**Defer Enhancement 1: PET Resin Price Forecasting.**

- **Rationale:** We currently lack the necessary historical data. Pursuing this now would result in an unreliable model.
- **Next Step:** The Finance Manager should begin systematically recording monthly PET resin prices in a simple spreadsheet or database. In 12‑18 months, we will re‑evaluate this enhancement with a full dataset.

---

## 9. Formal Decision Sign‑Off

This document is provided for executive review. Please indicate the decision below.

| Decision | Approver | Signature | Date |
| :--- | :--- | :--- | :--- |
| **Approve Executive Summary Enhancement** | CEO | | |
| **Defer Price Forecasting Enhancement** | CEO | | |

**Upon approval, the development team will be authorized to proceed with the implementation of the Automated Daily Executive Summary.**

---

**End of AI & Predictive Intelligence Feasibility Report v1.0**