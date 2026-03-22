# Irish Healthcare Compliance Checklist
## HIQA, Data Protection Commission, & Irish Employment Law

**Document Version:** 1.0
**Last Updated:** December 2025
**Compliance Year:** 2025-2026

---

## 1. HIQA (HEALTH INFORMATION AND QUALITY AUTHORITY) COMPLIANCE

### 1.1 National Standards for Home Support Services 2024 (Draft)

**Status:** 🟡 Regulation coming into force - Prepare now

| Requirement | AuditReady Implementation | Status |
|-------------|---------------------------|--------|
| **Theme 1: Person-Centred Care** |||
| Staff training records accessible | ✓ Automated tracking & expiry alerts | ✓ Compliant |
| Evidence of staff competency | ✓ Certificate verification & storage | ✓ Compliant |
| **Theme 2: Effective Care & Support** |||
| Staff qualifications documented | ✓ Professional registration tracking | ✓ Compliant |
| Medication training current | ✓ SAM certificate monitoring | ✓ Compliant |
| **Theme 3: Safe Care & Support** |||
| Manual handling training | ✓ 3-year validity tracking (HIQA req.) | ✓ Compliant |
| Safeguarding training | ✓ Mandatory training verification | ✓ Compliant |
| Fire safety training | ✓ 2-year validity tracking | ✓ Compliant |
| First aid/CPR current | ✓ 2-year validity tracking | ✓ Compliant |
| Infection control training | ✓ 2-year validity tracking | ✓ Compliant |
| **Theme 4: Leadership, Governance & Management** |||
| Audit trail for inspections | ✓ Encrypted audit log | ✓ Compliant |
| Compliance dashboard | ✓ Real-time status overview | ✓ Compliant |
| Risk management (expired docs) | ✓ Automated alerts & action items | ✓ Compliant |
| **Theme 5: Workforce** |||
| Garda Vetting (all staff) | ✓ 3-year re-vetting tracking | ✓ Compliant |
| Vetting re-application timeline | ✓ 60-day expiry warnings | ✓ Compliant |
| Staff file completeness | ✓ Missing document identification | ✓ Compliant |

### 1.2 Notification Requirements to HIQA

**New 2025 Timeline:** Faster reporting required

| Event | Timeline | AuditReady Support |
|-------|----------|-------------------|
| **Serious incident** | Within 3 days | Generate incident report with compliance status |
| **Staff changes** | Monthly return | Export carer list with current status |
| **Inspection preparation** | 24-48 hours notice | Instant compliance dashboard access |
| **Registration renewal** | Annual | Compliance rate metrics available |

---

## 2. DATA PROTECTION COMMISSION (DPC) COMPLIANCE

### 2.1 GDPR Implementation Checklist

| Requirement | Implementation | Evidence Location | Status |
|-------------|----------------|-------------------|--------|
| **Article 5 - Principles** ||||
| Lawfulness, fairness, transparency | Privacy notice, consent banner | `src/components/PrivacyNotice.tsx` | ✓ |
| Purpose limitation | Single defined purpose | `docs/ROPA.md` Section 2.1 | ✓ |
| Data minimization | 4000 char limit to AI | `src/lib/claude.ts` line 9 | ✓ |
| Accuracy | Rectification function | `src/lib/data-subject-rights.ts` | ✓ |
| Storage limitation | 7-year retention policy | `src/lib/data-retention.ts` | ✓ |
| Integrity & confidentiality | AES-256-GCM encryption | `src/lib/encryption.ts` | ✓ |
| Accountability | ROPA, DPIA, audit logs | `docs/` + `src/lib/audit-log.ts` | ✓ |
| **Article 6 - Lawful Basis** ||||
| Consent obtained | Privacy consent banner | `src/components/PrivacyNotice.tsx` | ✓ |
| Consent withdrawable | `withdrawConsent()` function | `src/lib/data-subject-rights.ts` | ✓ |
| Legitimate interest assessed | LIA in DPIA | `docs/DPIA.md` Section 1.2 | ✓ |
| **Article 9 - Special Category Data** ||||
| Garda Vetting (criminal records) | Explicit consent + legal obligation | Privacy notice disclosure | ✓ |
| Encryption of special category data | AES-256-GCM | `src/lib/encryption.ts` | ✓ |
| **Articles 12-14 - Information** ||||
| Privacy notice provided | On first visit | `src/components/PrivacyNotice.tsx` | ✓ |
| Article 13 requirements met | All required info provided | Privacy notice content | ✓ |
| **Articles 15-22 - Data Subject Rights** ||||
| Right of access (SAR) | `generateSubjectAccessRequest()` | `src/lib/data-subject-rights.ts` | ✓ |
| Right to rectification | `rectifyPersonalData()` | `src/lib/data-subject-rights.ts` | ✓ |
| Right to erasure | `erasePersonalData()` | `src/lib/data-subject-rights.ts` | ✓ |
| Right to restriction | `restrictProcessing()` | `src/lib/data-subject-rights.ts` | ✓ |
| Right to data portability | `exportPersonalDataPortable()` | `src/lib/data-subject-rights.ts` | ✓ |
| Right to object | Stop using application | User action | ✓ |
| **Article 25 - Data Protection by Design** ||||
| Privacy by design | Encryption enabled by default | Architecture | ✓ |
| Privacy by default | No data stored without consent | Privacy banner | ✓ |
| **Article 28 - Processors** ||||
| DPA with Anthropic | **REQUIRED before production** | `docs/ANTHROPIC_DPA.md` | ⚠️ Pending |
| Processor obligations documented | DPA requirements listed | `docs/ANTHROPIC_DPA.md` | ✓ |
| **Article 30 - Records of Processing** ||||
| ROPA maintained | Comprehensive ROPA | `docs/ROPA.md` | ✓ |
| ROPA updated annually | Review date set | ROPA Section 5 | ✓ |
| **Article 32 - Security** ||||
| Encryption at rest | AES-256-GCM | `src/lib/encryption.ts` | ✓ |
| Encryption in transit | HTTPS/TLS | `next.config.ts` | ✓ |
| Pseudonymization | Random document IDs | `src/lib/storage.ts` | ✓ |
| Access control | Browser-based (single user) | Architecture | ⚠️ Multi-user requires auth |
| **Article 33-34 - Breach Notification** ||||
| Breach detection capability | Audit logs | `src/lib/audit-log.ts` | ✓ |
| Breach notification procedure | Documented in ROPA | `docs/ROPA.md` Section 4 | ✓ |
| 72-hour timeline understood | Yes | ROPA | ✓ |
| **Article 35 - DPIA** ||||
| DPIA conducted | Comprehensive DPIA | `docs/DPIA.md` | ✓ |
| High risk processing identified | Yes (special category data) | DPIA Section 3 | ✓ |
| Mitigations documented | All risks addressed | DPIA Section 4 | ✓ |
| **Article 44-50 - International Transfers** ||||
| Third country identified | USA (Anthropic) | ROPA Section 2.6 | ✓ |
| Transfer mechanism | SCCs required | `docs/ANTHROPIC_DPA.md` | ⚠️ Pending |
| Supplementary measures | Encryption + data minimization | Implementation | ✓ |

### 2.2 Irish Data Protection Act 2018 Specifics

| Requirement | Implementation | Status |
|-------------|----------------|--------|
| **Section 42 - Special Category Data** |||
| Substantial public interest | HIQA compliance | ✓ Documented |
| Appropriate safeguards | Encryption + DPA | ✓ Implemented |
| **Section 53 - Employment Context** |||
| Fair processing | Privacy notice provided | ✓ |
| Proportionate data collection | Only compliance-relevant data | ✓ |
| **Breach Notification (Irish Specifics)** |||
| DPC notification within 72 hours | Procedure documented | ✓ |
| Data subject notification if high risk | Procedure documented | ✓ |

---

## 3. IRISH EMPLOYMENT LAW COMPLIANCE

### 3.1 Employment Records Retention

| Record Type | Minimum Retention | AuditReady Setting | Compliance |
|-------------|------------------|-------------------|------------|
| **General employment records** | 3 years after termination | 7 years | ✓ Exceeds |
| **Payroll records** | 6 years | N/A (not processed) | N/A |
| **Tax records** | 6 years | N/A (not processed) | N/A |
| **Health & safety training** | Duration of employment + 10 years | 7 years | ⚠️ Consider extension |
| **Garda Vetting** | No specific requirement | 3 years (re-vetting cycle) | ✓ |
| **Insurance records** | 7 years | 7 years | ✓ |

**Recommendation:** Extend health & safety training retention to 10 years for full compliance.

### 3.2 Garda Vetting Requirements

**National Vetting Bureau Acts 2012-2016**

| Requirement | AuditReady Implementation | Status |
|-------------|---------------------------|--------|
| **All staff must be vetted** | Garda Vetting tracking | ✓ |
| **Re-vetting every 3 years** | 3-year expiry tracking | ✓ |
| **60-day advance notice** | 60-day expiry warnings | ✓ |
| **NIL disclosure documented** | Disclosure status field | ✓ |
| **Vetting retained on file** | Encrypted storage | ✓ |

---

## 4. HEALTH AND SAFETY AUTHORITY (HSA) COMPLIANCE

### 4.1 Safety, Health and Welfare at Work Act 2005

| Requirement | Certificate Type | AuditReady Tracking | Status |
|-------------|-----------------|---------------------|--------|
| **Manual handling training** | Manual Handling & People Moving | ✓ 3-year validity | ✓ |
| **First aid provision** | Occupational First Aid | ✓ 2-year validity | ✓ |
| **Fire safety training** | Fire Safety Awareness | ✓ 2-year validity | ✓ |
| **Training records accessible** | Audit dashboard | ✓ Instant access | ✓ |
| **Training refresher tracking** | Expiry warnings | ✓ 30-day alerts | ✓ |

---

## 5. PROFESSIONAL REGISTRATION BODIES

### 5.1 NMBI (Nursing and Midwifery Board of Ireland)

| Requirement | Tracking | Status |
|-------------|----------|--------|
| Current NMBI registration | ✓ Registration number stored | ✓ |
| Annual renewal | ✓ 12-month validity | ✓ |
| CPD requirements | Manual verification required | ⚠️ Out of scope |

### 5.2 CORU (Health and Social Care Professionals)

| Requirement | Tracking | Status |
|-------------|----------|--------|
| Current CORU registration | ✓ Registration number stored | ✓ |
| Annual renewal | ✓ 12-month validity | ✓ |

---

## 6. INSURANCE & INDEMNITY

### 6.1 Professional Indemnity Insurance

| Requirement | AuditReady Tracking | Status |
|-------------|---------------------|--------|
| **Valid insurance certificate** | ✓ Insurance document type | ✓ |
| **Annual renewal** | ✓ 12-month validity | ✓ |
| **Minimum coverage €6.5M** | Coverage amount field | ✓ Documented |
| **30-day renewal warning** | ✓ Expiry alerts | ✓ |

---

## 7. COMPLIANCE READINESS ASSESSMENT

### 7.1 Current Status Summary

| Compliance Area | Status | Action Required |
|----------------|--------|-----------------|
| **HIQA 2025-2026 Standards** | 🟢 Compliant | Continue monitoring |
| **GDPR (General)** | 🟢 Compliant | Maintain ROPA/DPIA updates |
| **GDPR (Special Category Data)** | 🟡 Partial | Execute Anthropic DPA |
| **GDPR (Third-Country Transfer)** | 🟡 Partial | Sign SCCs with Anthropic |
| **Irish Data Protection Act 2018** | 🟢 Compliant | No action |
| **Employment Law Retention** | 🟡 Partial | Extend H&S training retention |
| **Garda Vetting** | 🟢 Compliant | No action |
| **Health & Safety (HSA)** | 🟢 Compliant | No action |
| **Professional Registration** | 🟢 Compliant | No action |
| **Insurance Requirements** | 🟢 Compliant | No action |

### 7.2 Pre-Production Checklist

**Must Complete Before Processing Real Data:**

- [ ] Execute Data Processing Agreement with Anthropic
- [ ] Sign Standard Contractual Clauses (EU→US transfer)
- [ ] Implement authentication & role-based access control
- [ ] Conduct staff training on data protection
- [ ] Test incident response procedure
- [ ] Extend retention period for H&S training (optional)
- [ ] Review and approve ROPA with DPO
- [ ] Review and approve DPIA with DPO
- [ ] Obtain MD/CEO sign-off on DPIA

---

## 8. ONGOING COMPLIANCE ACTIVITIES

### 8.1 Monthly
- Review audit logs for anomalies
- Check for expired certificates
- Process any data subject rights requests

### 8.2 Quarterly
- Run retention policy report
- Review Anthropic DPA compliance
- Security assessment

### 8.3 Annually
- ROPA update and approval
- DPIA review
- HIQA standards review (for regulatory changes)
- Staff data protection training refresher

---

## 9. USEFUL CONTACTS

### Irish Regulatory Bodies

| Organization | Phone | Email | Website |
|--------------|-------|-------|---------|
| **HIQA** | 01 814 7400 | info@hiqa.ie | [hiqa.ie](https://www.hiqa.ie) |
| **Data Protection Commission** | 057 868 4800 | info@dataprotection.ie | [dataprotection.ie](https://www.dataprotection.ie) |
| **Health and Safety Authority** | 1890 289 389 | wcu@hsa.ie | [hsa.ie](https://www.hsa.ie) |
| **Garda National Vetting Bureau** | 01 666 3000 | gvb@garda.ie | [vetting.garda.ie](https://vetting.garda.ie) |
| **NMBI** | 01 639 8500 | support@nmbi.ie | [nmbi.ie](https://www.nmbi.ie) |
| **CORU** | 01 293 3160 | info@coru.ie | [coru.ie](https://www.coru.ie) |

---

**Document Owner:** Compliance Manager
**Review Frequency:** Quarterly
**Next Review:** March 2026

