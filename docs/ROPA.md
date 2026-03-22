# Record of Processing Activities (ROPA)
## GDPR Article 30 - AuditReady

**Document Version:** 1.0
**Last Updated:** December 2025
**Controller:** [Your Organization Name]
**Review Frequency:** Annual (or when processing changes)

---

## 1. DATA CONTROLLER INFORMATION

| Field | Details |
|-------|---------|
| **Organization Name** | [Your Organization Name] |
| **Address** | [Your Address] |
| **Contact Person** | [Data Protection Officer/Compliance Manager] |
| **Email** | [Contact Email] |
| **Phone** | [Contact Phone] |
| **DPC Registration** | [Data Protection Commission Registration Number if applicable] |

---

## 2. PROCESSING ACTIVITY #1: Carer Compliance Management

### 2.1 Purpose of Processing
- **Primary Purpose:** Healthcare compliance document management and HIQA audit preparation
- **Secondary Purposes:**
  - Training certificate tracking and expiry monitoring
  - Garda Vetting re-vetting schedule management
  - Regulatory compliance verification (HIQA 2025-2026 standards)
  - Audit trail maintenance for accountability

### 2.2 Legal Basis for Processing

| Category | Legal Basis | Article |
|----------|-------------|---------|
| **General Personal Data** | Consent + Legitimate Interest | GDPR Art. 6(1)(a) + 6(1)(f) |
| **Special Category Data** (Garda Vetting - criminal records) | Explicit Consent + Legal Obligation | GDPR Art. 9(2)(a) + 9(2)(b) |
| **Employment Data** | Contract + Legal Obligation | GDPR Art. 6(1)(b) + 6(1)(c) |

**Legitimate Interest Assessment:**
- Interest: Ensuring compliance with Irish healthcare regulations (HIQA)
- Necessity: Manual compliance checking is time-prohibitive and error-prone
- Balancing Test: Data subjects benefit from accurate compliance tracking; minimal data processed; high security measures
- **Conclusion:** Legitimate interest established

### 2.3 Categories of Data Subjects
1. **Healthcare Workers (Carers)**
   - Employed staff
   - Contract workers
   - Agency carers
   - Temporary staff

2. **Compliance Officers** (system users)
   - Internal compliance managers
   - Audit coordinators

### 2.4 Categories of Personal Data

| Category | Data Elements | Special Category? |
|----------|---------------|-------------------|
| **Identity Data** | Full name | No |
| **Professional Qualifications** | Certificate numbers, course names, issuing organizations | No |
| **Training Records** | Issue dates, expiry dates, training types | No |
| **Garda Vetting** | Disclosure number, issue/expiry dates, NIL/disclosure status | **YES - Criminal records (Art. 9)** |
| **Insurance Data** | Policy numbers, coverage amounts, dates | No |
| **Professional Registration** | NMBI/CORU numbers, registration dates | No |
| **Document Metadata** | File names, upload dates, document types | No |

### 2.5 Categories of Recipients

| Recipient | Purpose | Location | Safeguards |
|-----------|---------|----------|------------|
| **Data Controller** (your organization) | Primary processing | Ireland | Internal access controls |
| **Anthropic PBC** (Data Processor) | AI document analysis | USA | DPA required (Art. 28), SCCs, encryption, 30-day deletion |
| **HIQA** (Regulator) | Inspection/audit (if requested) | Ireland | Legal obligation |
| **Data Subjects** (upon SAR) | GDPR Art. 15 access rights | N/A | Encrypted export |

**No other third parties receive data.**

### 2.6 Transfers to Third Countries

| Third Country | Recipient | Transfer Mechanism | Additional Safeguards |
|---------------|-----------|-------------------|----------------------|
| **USA** | Anthropic PBC | Standard Contractual Clauses (SCCs) | - AES-256-GCM encryption in transit<br>- Data minimization (max 4000 chars)<br>- 30-day deletion policy<br>- No EU→US adequacy decision (post-Schrems II) |

**Supplementary Measures:**
- Client-side encryption before transmission
- Pattern redaction of identifiers (recommended)
- Minimal data transmitted (document text only, no user identity)

### 2.7 Retention Periods

| Data Type | Retention Period | Legal Basis | Disposal Method |
|-----------|-----------------|-------------|-----------------|
| **Compliance Documents** | 7 years from upload | Irish employment law recommendation | Permanent deletion (encrypted overwrite) |
| **Audit Logs** | 7 years minimum | GDPR Art. 5(2) accountability + Irish law | Encrypted storage, then deletion |
| **Temporary Processing Data** (Anthropic) | 30 days | Data Processor policy | Automatic deletion by Anthropic |

**Retention Policy Enforcement:**
- Automated retention policy checks
- Annual retention report review
- Manual override requires documented justification

### 2.8 Technical and Organizational Measures (Article 32)

#### 2.8.1 Technical Measures
| Measure | Implementation |
|---------|----------------|
| **Encryption at Rest** | AES-256-GCM for localStorage (client-side) |
| **Encryption in Transit** | HTTPS/TLS 1.3, HSTS enabled |
| **Access Control** | Browser-based (sessionStorage keys), no backend auth yet |
| **Pseudonymization** | Document IDs pseudonymized with random strings |
| **Audit Logging** | All data operations logged with timestamps, encrypted |
| **Data Minimization** | Max 4000 characters sent to AI processor |
| **Content Security Policy** | XSS protection, frame-ancestors 'none' |
| **Integrity Checks** | Web Crypto API with authenticated encryption (GCM) |

#### 2.8.2 Organizational Measures
| Measure | Implementation |
|---------|----------------|
| **Privacy by Design** | Encryption enabled by default, minimal data collection |
| **Privacy by Default** | No data stored until user consent |
| **Data Protection Training** | Required for compliance officers using system |
| **Incident Response Plan** | [Define your breach notification procedure] |
| **Vendor Management** | DPA executed with Anthropic (required before production) |
| **Regular Audits** | Annual ROPA review, quarterly security assessment |
| **Access Limitations** | Role-based (to be implemented with authentication) |

### 2.9 Data Subject Rights Implementation

| Right | Article | Implementation Method |
|-------|---------|----------------------|
| **Right of Access** | 15 | `generateSubjectAccessRequest()` function |
| **Right to Rectification** | 16 | `rectifyPersonalData()` function |
| **Right to Erasure** | 17 | `erasePersonalData()` function with confirmation |
| **Right to Restriction** | 18 | `restrictProcessing()` function (manual review) |
| **Right to Data Portability** | 20 | `exportPersonalDataPortable()` (JSON format) |
| **Right to Object** | 21 | User can stop using application |
| **Right to Withdraw Consent** | 7(3) | `withdrawConsent()` - clears all data |

**Response Time:** Within 1 month of request (GDPR Art. 12(3))

---

## 3. PROCESSING ACTIVITY #2: Audit Logging & Accountability

### 3.1 Purpose
- Demonstrate GDPR compliance (Article 5(2) accountability principle)
- Security monitoring and breach detection
- Data subject rights request tracking

### 3.2 Legal Basis
- **Legal Obligation:** GDPR Article 5(2)
- **Legitimate Interest:** Security and fraud prevention

### 3.3 Data Collected
- Timestamp of operations
- Event type (upload, export, erasure, etc.)
- Data subject name (for relevant events)
- User agent string
- Operation details

### 3.4 Retention
- **Period:** 7 years (aligned with employment law)
- **Purpose:** Accountability even after data deletion

### 3.5 Recipients
- Data Controller (internal compliance team only)
- Data Subjects (upon SAR)

---

## 4. DATA BREACH PROCEDURES

### 4.1 Detection
- Audit log review (weekly)
- User reports
- System monitoring

### 4.2 Assessment
- Is personal data affected? (Yes/No)
- Is special category data affected? (Yes/No - Garda Vetting)
- Severity: Low/Medium/High/Critical
- Risk to data subjects: Likelihood + Impact

### 4.3 Notification Timeline
| Severity | DPC Notification | Data Subject Notification |
|----------|------------------|---------------------------|
| **Critical** (special category data) | Within 24 hours | Immediately |
| **High** | Within 72 hours | As soon as practicable |
| **Medium** | Within 72 hours | If high risk to rights |
| **Low** | Document internally | Not required |

### 4.4 Documentation
- Date/time of breach
- Nature of breach
- Categories of data affected
- Approximate number of data subjects
- Consequences and mitigation
- Measures taken to address breach

**Data Protection Commission Contact:**
- Email: info@dataprotection.ie
- Phone: +353 57 868 4800
- Online: https://www.dataprotection.ie/en/report-concern

---

## 5. REVIEW AND UPDATES

### 5.1 Review Triggers
- Annual scheduled review (December)
- Major system changes
- New processing activities
- Regulatory changes
- Data breach incidents
- HIQA guidance updates

### 5.2 Approval
| Role | Responsibility |
|------|----------------|
| **Data Protection Officer** | Review and approve ROPA |
| **Compliance Manager** | Technical accuracy verification |
| **MD/CEO** | Final approval |

### 5.3 Version History
| Version | Date | Changes | Approved By |
|---------|------|---------|-------------|
| 1.0 | Dec 2025 | Initial ROPA creation | [Name] |

---

## 6. APPENDICES

### Appendix A: Data Processing Agreement with Anthropic
- Status: **REQUIRED before production use**
- Location: `docs/ANTHROPIC_DPA.md`
- Execution Date: [To be completed]

### Appendix B: Standard Contractual Clauses (SCCs)
- Module: Controller-to-Processor
- EU Commission template: 2021/914
- Status: To be executed with Anthropic

### Appendix C: Data Protection Impact Assessment (DPIA)
- Location: `docs/DPIA.md`
- Required: Yes (special category data processing)
- Last Review: [Date]

---

**Document Owner:** [Data Protection Officer Name]
**Next Review Date:** December 2026
**Distribution:** Internal - Confidential

