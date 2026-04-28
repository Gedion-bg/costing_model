# Disaster Recovery Test Log
## South Spring Suite v3.0 – Week 18

**Document ID:** DR‑LOG‑001  
**Version:** 1.0  
**Test Date:** _______________  
**Test Coordinator:** Lead Architect  
**Recovery Team:** Plant IT Support, Finance Manager

---

## 1. Pre‑Test Status

| Item | Status | Notes |
| :--- | :--- | :--- |
| Production server operational | ✅ / ❌ | |
| Backup timer active (last backup within 15 min) | ✅ / ❌ | Last backup time: ________ |
| NAS mounted or local backup accessible | ✅ / ❌ | Path: ________ |
| Cold spare hardware available | ✅ / ❌ | |
| Test transaction created at: | ________ (timestamp) | |

---

## 2. Simulated Crash

| Event | Timestamp (HH:MM:SS) | Notes |
| :--- | :--- | :--- |
| Crash declared | ________ | |
| Failure type simulated | ________ | (e.g., MySQL data directory renamed) |
| Services stopped | ________ | `southspring-api`, `mysql`, `nginx` |

---

## 3. Recovery Execution

| Step | Action | Start Time | End Time | Notes |
| :--- | :--- | :--- | :--- | :--- |
| 1 | Provision replacement hardware / OS install | ________ | ________ | |
| 2 | Mount backup storage (NAS/USB) | ________ | ________ | |
| 3 | Run `restore.sh` | ________ | ________ | |
| 4 | Database restored | ________ | ________ | |
| 5 | Services started | ________ | ________ | |
| 6 | Health check passed | ________ | ________ | |
| 7 | Finance Manager validation | ________ | ________ | |

**Backup file used:** ________  

---

## 4. RTO Calculation

| Metric | Value |
| :--- | :--- |
| Crash declared at | ________ |
| System fully operational at | ________ |
| **Total Recovery Time** | ________ minutes |
| **RTO Target** | 240 minutes (4 hours) |
| **RTO Met?** | ✅ / ❌ |

---

## 5. RPO Verification

| Metric | Value |
| :--- | :--- |
| Test transaction created at | ________ |
| Last backup before crash | ________ |
| **Data Loss Window** | ________ minutes |
| **RPO Target** | 15 minutes |
| **RPO Met?** | ✅ / ❌ |

*Run `node scripts/verify-rpo.js` to automatically calculate data loss.*

---

## 6. Post‑Recovery Validation

| Check | Status | Notes |
| :--- | :--- | :--- |
| Login successful (CEO) | ✅ / ❌ | |
| Dashboard loads | ✅ / ❌ | |
| Material Shock Simulator works | ✅ / ❌ | |
| Finance Manager confirms GL balance | ✅ / ❌ | |
| Backup timer re‑enabled | ✅ / ❌ | |

---

## 7. Issues Encountered

*(Describe any problems and how they were resolved.)*

_______________________________________________________________________________
_______________________________________________________________________________

---

## 8. Sign‑Off

| Role | Name | Signature | Date |
| :--- | :--- | :--- | :--- |
| **Lead Architect** | | | |
| **Finance Manager** | | | |
| **Plant IT Support** | | | |

---

**End of DR Test Log v1.0**