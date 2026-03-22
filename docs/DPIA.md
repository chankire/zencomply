# Data Protection Impact Assessment (DPIA)
## GDPR Article 35 - AuditReady

**Assessment Date:** December 2025
**Assessor:** [Name, Role]
**Review Date:** December 2026
**DPIA Status:** ⚠️ Required (Special Category Data Processing)

---

## EXECUTIVE SUMMARY

**Project:** AuditReady - AI-Powered Compliance Audit Automation
**Risk Level:** 🟡 **MEDIUM-HIGH** (Special category data + third-country transfer + automated processing)
**Recommendation:** **PROCEED with additional safeguards**

**Key Risks Identified:**
1. ⚠️ Processing of special category data (Garda Vetting - criminal records)
2. ⚠️ Third-country data transfer to USA (Anthropic)
3. ⚠️ Automated decision-making (AI document analysis)
4. ✓ Mitigations implemented: Encryption, data minimization, SCCs, consent

---

## 1. NECESSITY AND PROPORTIONALITY

### 1.1 Description of Processing

**What:** Automated extraction and compliance checking of healthcare worker certification documents

**How:**
1. User uploads document (PDF/image/DOCX)
2. Document converted to text
3. Text sent to Anthropic Claude AI (USA) for analysis
4. Extracted data stored locally (encrypted) in browser
5. Compliance status calculated against HIQA standards

**Why:**
- Current manual process takes 45 minutes per carer file
- High error rate in manual checking
- HIQA inspections require quick access to compliance status
- Automated system reduces time to 2-5 minutes (97% improvement)

### 1.2 Lawful Basis

| Data Category | Lawful Basis | Article |
|---------------|--------------|---------|
| **General Personal Data** | Consent + Legitimate Interest | 6(1)(a) + 6(1)(f) |
| **Special Category Data** (Garda Vetting) | Explicit Consent | 9(2)(a) |
| **Employment Data** | Contract + Legal Obligation | 6(1)(b) + 6(1)(c) |

**Legitimate Interest Test:**
- ✓ Legitimate aim: Compliance with HIQA regulations
- ✓ Necessary: Manual checking insufficient for regulatory requirements
- ✓ Balanced: Benefits outweigh privacy impact with safeguards
- ✓ Least intrusive: Data minimization + encryption implemented

### 1.3 Necessity Assessment

**Is the processing necessary?**
- ✓ Yes - Required by HIQA regulations
- ✓ Yes - Cannot reasonably achieve purpose by other means
- ✓ Yes - Benefits to data subjects (accurate compliance tracking)

**Could we use less data?**
- ✓ Data minimization implemented (max 4000 characters to AI)
- ✓ Only compliance-relevant data extracted
- ✗ Cannot process without personal names (compliance tied to individuals)

---

## 2. STAKEHOLDER CONSULTATION

### 2.1 Internal Stakeholders

| Stakeholder | Consultation Method | Date | Feedback |
|-------------|---------------------|------|----------|
| **Compliance Manager** | Meeting | [Date] | Supports project, requests audit trail |
| **HR Manager** | Email | [Date] | Concerned about data security, satisfied with encryption |
| **IT Security** | Technical review | [Date] | Approved security measures |
| **Legal/DPO** | Formal review | [Date] | Requires DPA with Anthropic before production |

### 2.2 External Stakeholders

| Stakeholder | Consultation Method | Outcome |
|-------------|---------------------|---------|
| **Data Subjects (Carers)** | Privacy Notice | Consent mechanism implemented |
| **Anthropic (Processor)** | DPA negotiation | DPA required before production use |
| **Data Protection Commission** | [If consulted] | [Outcome] |

### 2.3 Data Subject Views
- **Concern:** "Will my Garda Vetting be shared?"
  - **Mitigation:** Anthropic DPA requires data deletion after 30 days; no training use
- **Concern:** "Can I see what data is stored?"
  - **Mitigation:** Subject Access Request function implemented
- **Concern:** "Can I delete my data?"
  - **Mitigation:** Right to erasure function implemented

---

## 3. RISK ASSESSMENT

### 3.1 Risk Identification

#### RISK #1: Special Category Data Breach (Garda Vetting)
- **Likelihood:** Medium (client-side storage, encryption mitigates)
- **Severity:** Critical (criminal records disclosure)
- **Impact:** Discrimination, reputational damage, DPC enforcement

**Mitigation:**
- ✓ AES-256-GCM encryption
- ✓ Encryption key in sessionStorage (ephemeral)
- ✓ HTTPS/TLS for transmission
- ✓ Content Security Policy (XSS protection)
- ⚠️ **Residual Risk:** Medium → Acceptable with monitoring

#### RISK #2: Third-Country Transfer to USA (No Adequacy Decision)
- **Likelihood:** Certain (Anthropic is US-based)
- **Severity:** High (post-Schrems II compliance risk)
- **Impact:** DPC enforcement, data subject rights violations

**Mitigation:**
- ✓ Standard Contractual Clauses (SCCs) required
- ✓ Data minimization (max 4000 chars)
- ✓ Encryption in transit
- ✓ 30-day deletion by Anthropic
- ✓ Supplementary measures (client-side encryption)
- ⚠️ **Residual Risk:** Medium → Acceptable with SCCs + encryption

#### RISK #3: Automated Decision-Making (AI Analysis)
- **Likelihood:** Certain (AI used for extraction)
- **Severity:** Medium (not fully automated decisions)
- **Impact:** Incorrect compliance status, human review mitigates

**Mitigation:**
- ✓ Human review of AI outputs (recommended)
- ✓ Confidence scores provided (0.0-1.0)
- ✓ Users can manually correct errors
- ✓ Not used for hiring/firing decisions
- ⚠️ **Residual Risk:** Low → Acceptable (AI is assistive, not determinative)

#### RISK #4: Unauthorized Access (No Backend Authentication)
- **Likelihood:** Medium (client-side only, no multi-user auth)
- **Severity:** High (access control limited)
- **Impact:** Unauthorized viewing of carer data

**Mitigation:**
- ✓ Browser-level access control (localhost/single user)
- ⚠️ **Gaps:** No role-based access control, no audit of user access
- 🔴 **Required for Production:** Implement authentication + RBAC

#### RISK #5: Data Not Deleted After Retention Period
- **Likelihood:** Medium (manual enforcement)
- **Severity:** Medium (GDPR storage limitation violation)
- **Impact:** DPC enforcement, data subject complaints

**Mitigation:**
- ✓ Retention policy functions implemented
- ✓ Automated retention reports
- ⚠️ **Gaps:** Manual execution required
- 🔴 **Required for Production:** Automated retention policy enforcement

#### RISK #6: Vendor Lock-In / Processor Unavailability
- **Likelihood:** Low (Anthropic is stable)
- **Severity:** Medium (service disruption)
- **Impact:** Cannot process new documents

**Mitigation:**
- ✓ Data exportable in portable format (JSON)
- ✓ No proprietary data formats
- ⚠️ **Contingency:** Identify backup AI provider or self-hosted option

### 3.2 Risk Matrix

| Risk | Likelihood | Severity | Risk Level | Mitigation Status |
|------|------------|----------|------------|-------------------|
| **Garda Vetting Breach** | Medium | Critical | 🟠 High | ✓ Mitigated → Medium |
| **Third-Country Transfer** | Certain | High | 🟠 High | ✓ Mitigated → Medium |
| **AI Decision-Making** | Certain | Medium | 🟡 Medium | ✓ Mitigated → Low |
| **Unauthorized Access** | Medium | High | 🟠 High | ⚠️ Partial → Requires Auth |
| **Retention Non-Compliance** | Medium | Medium | 🟡 Medium | ⚠️ Partial → Needs Automation |
| **Vendor Unavailability** | Low | Medium | 🟢 Low | ✓ Acceptable |

**Overall Risk Level:** 🟡 **MEDIUM-HIGH** (acceptable with additional safeguards)

---

## 4. MEASURES TO ADDRESS RISKS

### 4.1 Implemented Measures

| Measure | Type | GDPR Article | Status |
|---------|------|--------------|--------|
| **AES-256-GCM Encryption** | Technical | 32(1)(a) | ✓ Implemented |
| **Encryption Key Management** | Technical | 32(1)(a) | ✓ SessionStorage (ephemeral) |
| **Privacy Notice & Consent** | Organizational | 13, 7 | ✓ Implemented |
| **Data Minimization** | Technical | 5(1)(c) | ✓ Max 4000 chars |
| **Audit Logging** | Technical | 5(2) | ✓ Implemented |
| **Subject Access Request** | Organizational | 15 | ✓ Implemented |
| **Right to Erasure** | Organizational | 17 | ✓ Implemented |
| **Data Portability** | Organizational | 20 | ✓ Implemented |
| **Content Security Policy** | Technical | 32(1)(b) | ✓ Implemented |
| **Retention Policy** | Organizational | 5(1)(e) | ✓ Implemented |

### 4.2 Required Before Production

| Measure | Type | Deadline | Owner |
|---------|------|----------|-------|
| **Authentication & RBAC** | Technical | Before go-live | IT Team |
| **Anthropic DPA Execution** | Organizational | Before go-live | Legal/DPO |
| **Standard Contractual Clauses** | Organizational | Before go-live | Legal/DPO |
| **Automated Retention Enforcement** | Technical | Within 3 months | IT Team |
| **Incident Response Plan** | Organizational | Before go-live | DPO |
| **Staff Training** | Organizational | Before go-live | HR + Compliance |

### 4.3 Recommended Enhancements

| Enhancement | Priority | Benefit |
|-------------|----------|---------|
| **Pattern Redaction** (PPS numbers, emails) | Medium | Reduce sensitive data to AI |
| **EU-Based AI Alternative** | Low | Eliminate third-country transfer |
| **Two-Factor Authentication** | High | Stronger access control |
| **Automated Backup** | Medium | Business continuity |
| **Penetration Testing** | Medium | Identify vulnerabilities |

---

## 5. COMPLIANCE WITH GDPR PRINCIPLES

| Principle | Article | Compliance | Evidence |
|-----------|---------|------------|----------|
| **Lawfulness, Fairness, Transparency** | 5(1)(a) | ✓ | Privacy notice, consent mechanism |
| **Purpose Limitation** | 5(1)(b) | ✓ | Single defined purpose (compliance management) |
| **Data Minimization** | 5(1)(c) | ✓ | 4000 char limit, only compliance data extracted |
| **Accuracy** | 5(1)(d) | ⚠️ Partial | Rectification function available, AI confidence scores |
| **Storage Limitation** | 5(1)(e) | ✓ | 7-year retention policy implemented |
| **Integrity & Confidentiality** | 5(1)(f) | ✓ | AES-256-GCM encryption, CSP, HTTPS |
| **Accountability** | 5(2) | ✓ | This DPIA, audit logs, ROPA |

---

## 6. DECISION

### 6.1 DPIA Outcome

**Decision:** ✓ **PROCEED** with AuditReady implementation

**Conditions:**
1. ✅ All "Required Before Production" measures must be completed
2. ✅ Anthropic DPA executed and SCCs signed
3. ✅ Authentication and RBAC implemented
4. ✅ Staff training on data protection completed
5. ✅ Incident response plan documented and tested

### 6.2 Sign-Off

| Role | Name | Signature | Date |
|------|------|-----------|------|
| **Data Protection Officer** | [Name] | _____________ | _______ |
| **Compliance Manager** | [Name] | _____________ | _______ |
| **IT Security Manager** | [Name] | _____________ | _______ |
| **Managing Director** | [Name] | _____________ | _______ |

### 6.3 DPC Consultation Required?

**Question:** Does this DPIA indicate high residual risk requiring DPC consultation? (Art. 36)

**Assessment:** ⚠️ **BORDERLINE**
- Special category data: Yes
- Third-country transfer: Yes
- Residual risk level: Medium (with mitigations)

**Recommendation:**
- **Option 1:** Implement all required safeguards first, then reassess
- **Option 2:** Proactively consult DPC for guidance on third-country transfer
- **Option 3:** Proceed without consultation (justified by mitigations)

**Decision:** [To be determined by DPO/Legal]

---

## 7. REVIEW AND MONITORING

### 7.1 Review Schedule
- **Next Review:** December 2026 (annual)
- **Ad-hoc Review Triggers:**
  - System architecture changes
  - New processing purposes
  - Data breach incident
  - DPC guidance updates
  - HIQA regulation changes

### 7.2 Monitoring Indicators
- Audit log review (weekly)
- Retention policy compliance (quarterly)
- Access control review (monthly when multi-user)
- Vendor performance (quarterly)
- Data subject rights requests (ongoing)

### 7.3 Version History

| Version | Date | Changes | Assessor |
|---------|------|---------|----------|
| 1.0 | Dec 2025 | Initial DPIA | [Name] |

---

## APPENDICES

**Appendix A:** Anthropic Privacy Policy Analysis
**Appendix B:** Standard Contractual Clauses Template
**Appendix C:** Legitimate Interest Assessment (LIA)
**Appendix D:** Data Flow Diagrams
**Appendix E:** Incident Response Procedure

---

**Document Classification:** CONFIDENTIAL - INTERNAL USE ONLY
**Document Owner:** Data Protection Officer
**Distribution:** Management, Legal, IT Security, Compliance

