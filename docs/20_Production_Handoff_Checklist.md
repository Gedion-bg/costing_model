# Production Handoff Checklist
## South Spring Suite v3.0 – Week 20

**Document ID:** HOF‑CHK‑001  
**Version:** 1.0

---

## 1. Infrastructure Verification

| Item | Status | Notes |
| :--- | :--- | :--- |
| Production server running Ubuntu 22.04 | ✅ / ❌ | |
| Static IP assigned and documented | ✅ / ❌ | IP: ________ |
| SSL certificate installed | ✅ / ❌ | |
| Nginx configured and serving frontend | ✅ / ❌ | |
| `southspring-api` systemd service enabled and running | ✅ / ❌ | |
| MySQL database backed by 15‑minute timer | ✅ / ❌ | |
| NAS mount (or local backup) verified | ✅ / ❌ | Path: ________ |

---

## 2. Access Credentials (Stored Securely)

| Credential | Provided To | Verified |
| :--- | :--- | :--- |
| Server SSH | Plant IT | ✅ / ❌ |
| MySQL root | Plant IT | ✅ / ❌ |
| Application admin (CEO) | CEO | ✅ / ❌ |
| Finance Manager login | Finance Manager | ✅ / ❌ |
| Plant Lead login | Plant Lead | ✅ / ❌ |
| Auditor login | Auditor | ✅ / ❌ |

---

## 3. Documentation Handoff

| Document | Format | Delivered |
| :--- | :--- | :--- |
| Survival Runbook | Printed + PDF | ✅ / ❌ |
| Forensic Manual | PDF | ✅ / ❌ |
| Training Sign‑Off Sheets | Signed copies filed | ✅ / ❌ |
| SIMS Schedule & Gate Sign‑Offs | Archived | ✅ / ❌ |

---

## 4. Final System Validation

| Test | Performed By | Result |
| :--- | :--- | :--- |
| CEO logs in and views dashboard | CEO | ✅ / ❌ |
| Finance Manager runs monthly close simulation | Finance Manager | ✅ / ❌ |
| Plant Lead enters test machine minutes | Plant Lead | ✅ / ❌ |
| Backup restoration test (dry run) | Plant IT | ✅ / ❌ |

---

## 5. Support Escalation

| Tier | Contact | Phone / Email |
| :--- | :--- | :--- |
| Tier 1 (Plant IT) | [Name] | [Contact] |
| Tier 2 (Lead Architect) | [Name] | [Contact] |
| Emergency | [Name] | [Contact] |

---

## 6. Handoff Sign‑Off

| Role | Name | Signature | Date |
| :--- | :--- | :--- | :--- |
| **Lead Architect** | | | |
| **CEO** | | | |