# ZenComplyAI — Product Architecture & Roadmap

> Enterprise compliance automation for Irish home care providers.
> Authored: 2026-03-22 | Version: 1.0 | Status: Planning

---

## 1. Problem Statement

Home care providers contracted by the HSE must maintain auditable staff files for every Home Support Worker (HSW). The HSE Audit Tool (V3.5, March 2026) evaluates providers across **10 sections and 50+ questions**, scoring each 0–100%. Providers scoring below 85% in any section must submit corrective documentation. Below 50% triggers urgent action. At 0%, the provider faces potential shutdown.

**The current reality:**
- Staff spend **entire days** opening PDFs and manually extracting dates into systems
- Documents arrive in mixed formats: PDF, DOCX, PNG images of physical documents
- Naming conventions are inconsistent — files are scanned and uploaded without proper naming
- Human error in date transcription leads to missed expiry dates
- Foreign documents are unreadable and need manual flagging
- No automated corrective action tracking when compliance gaps are found
- Branches perform their own internal audits with no standardised tooling
- Data quality is described by the customer as "very bad"

**The commercial opportunity:**
- Every HSE-contracted home care provider in Ireland faces this exact problem
- The industry has thin margins — providers cannot afford dedicated IT staff
- Non-compliance risks: HSE embargo on patient referrals, HIQA risk of shutdown
- Directors of HCCI (industry body) confirm providers are worried about auditing
- Reduce per-carer audit from **45 minutes to 5 minutes**

---

## 2. Customer Environment (Right at Home — First Customer)

| Aspect | Detail |
|--------|--------|
| **File Storage** | Microsoft SharePoint |
| **Business Management System** | OneTouch (3rd party) |
| **Ecosystem** | Microsoft 365 (SharePoint, Outlook, Teams) |
| **HSELand Integration** | Some certs auto-update into existing compliance tracker |
| **Document Flow** | Email → SharePoint → OneTouch |
| **Branch Structure** | Multiple branches, each doing own internal audits |
| **Audit Frequency** | Monthly internal checks; HSE audits quarterly |
| **HSE Audit Scope** | 5 staff files or 5% of total HSWs (whichever greater) |

### Critical Constraint
**Files must not leave the customer's Microsoft environment.** The solution must either:
1. Run as a Microsoft-integrated app (SharePoint Add-in, Teams App, or Azure-hosted with Graph API access), OR
2. Process documents client-side with results stored back to SharePoint

---

## 3. Regulatory Framework

### 3.1 HSE Audit Tool V3.5 (Primary — 10 Sections)

The system must map **1:1** to every audit question. Each section below lists the audit questions the system must be able to answer with evidence.

#### Section 1: Recruitment Policy Governance (6 questions)
**Scope:** Organisation-level (not per-carer)
| Q# | Requirement | What System Must Track |
|----|------------|----------------------|
| 1.1 | Is there a Recruitment Policy? | Policy document exists (Y/N), upload location |
| 1.2 | Is it clearly dated? | Policy date extracted/confirmed |
| 1.3 | Is it signed by Policy Owner/senior manager? | Signature presence detected |
| 1.4 | Does it have a named policy owner? | Policy owner name extracted |
| 1.5 | Reviewed within past 3 years? | Last review date vs. today |
| 1.6 | Next review date identified (within 3 years)? | Next review date extracted |

#### Section 2: Recruitment Policy Compliance (6 questions)
**Scope:** Organisation-level
| Q# | Requirement | What System Must Track |
|----|------------|----------------------|
| 2.1 | Reference check procedures (incl. phone follow-up)? | Policy content analysis |
| 2.2 | Does procedure align with standard? (2 written refs, 1 from most recent employer, dated, signed, phone follow-up) | Policy content analysis |
| 2.3 | Garda Vetting & International Police Clearance procedures? | Policy content analysis |
| 2.4 | Does procedure align with standard? (6+ months abroad after 16th birthday = clearance per country) | Policy content analysis |
| 2.5 | Minimum qualifications for HSW role referenced? | Policy content analysis |
| 2.6 | Employee contract templates included? | Contract template presence |

#### Section 3: Complaints Policy Governance & Compliance (9 questions)
**Scope:** Organisation-level
| Q# | Requirement | What System Must Track |
|----|------------|----------------------|
| 3.1 | Complaints Policy exists? | Document exists |
| 3.2 | Clearly dated? | Date extracted |
| 3.3 | Signed by Policy Owner? | Signature detected |
| 3.4 | Named policy owner? | Name extracted |
| 3.5 | Reviewed within 3 years? | Review date |
| 3.6 | Designated Complaints Officer? | Officer name/role |
| 3.7 | Complaints Log exists? | Log document/system |
| 3.8 | Written complaints policy given to service users? | Evidence tracked |
| 3.9 | "Your Service Your Say" notification? | Evidence tracked |

#### Section 4: General Recruitment Compliance per Worker (13 questions)
**Scope:** Per-carer file — **This is the core of the product**
| Q# | Requirement | Document Type | Expiry Rule |
|----|------------|--------------|-------------|
| 4.1 | Face-to-face interview evidence | Interview record | None (pre-employment) |
| 4.2 | Career history with documented gaps | CV / career history | None |
| 4.3 | Two written references | Reference letters (x2) | None (pre-employment) |
| 4.4 | Follow-up telephone call with referee | Phone call record | None (pre-employment) |
| 4.5 | ID verification | Passport / driving licence / PSC | Check expiry |
| 4.6 | Garda Vetting at time of appointment | Garda Vetting cert | At appointment |
| 4.7 | Current Garda Vetting (if employed >3 years) | Garda Vetting cert | **Renew every 3 years** |
| 4.8 | International Police Clearance (if lived abroad 6+ months after age 16) | Police clearance cert(s) | At appointment; per country |
| 4.9 | Work permit (where required) | Work permit / GNIB / Stamp 4 | Check expiry |
| 4.10 | Contract of Employment with probationary period | Employment contract | None |
| 4.11 | Contract signed and dated by both parties | Signed contract | None |
| 4.12 | Driving docs (licence, car tax, car insurance) — if uses personal vehicle | 3 separate documents | **Check each expiry** |
| 4.13 | Medical Certificate of Fitness | Fit for work cert | Per employment |

#### Section 5: ID Badge Compliance (8 questions)
**Scope:** Per-carer
| Q# | Requirement | What System Must Track |
|----|------------|----------------------|
| 5.1 | ID Badge issued? | Badge record exists |
| 5.2 | Issue date + expiry date (max 24 months) | Dates, validate ≤24mo gap |
| 5.3 | Worker name displayed? | Badge content |
| 5.4 | Employing agency name displayed? | Badge content |
| 5.5 | HSE logo NOT used? | Badge content |
| 5.6 | Laminated/tamper-proof? | Badge format |
| 5.7 | Photo displayed? | Photo presence |
| 5.8 | Retrieved/renewed within 24 months? | Renewal tracking |

#### Section 6: Induction Training (5 questions)
**Scope:** Per-carer
| Q# | Requirement | What System Must Track |
|----|------------|----------------------|
| 6.1 | Care skills induction at commencement, before first assignment? | Training record, date vs. start date |
| 6.2 | Hand hygiene included? | Training content/modules |
| 6.3 | PPE included? | Training content/modules |
| 6.4 | Reporting structures + out-of-hours? | Training content/modules |
| 6.5 | Minimum 20 hours + 5 hours practical? | Training hours logged |

#### Section 7: Initial Supervision & Shadowing (3 questions)
**Scope:** Per-carer
| Q# | Requirement | What System Must Track |
|----|------------|----------------------|
| 7.1 | 8 hours supervised before working alone? | Shadowing record, hours |
| 7.2 | Involved more than one service user? | Shadowing record detail |
| 7.3 | Documented and signed by supervisor + HSW? | Signatures detected |

#### Section 8: QQI Level 5 & Mandatory Modules (3 questions — OR logic)
**Scope:** Per-carer
| Q# | Requirement | What System Must Track |
|----|------------|----------------------|
| 8.1 | QQI Level 5 Care Skills + Care of the Older Person? | QQI cert with module names |
| 8.2 | **OR** equivalent qualification (e.g. nursing degree)? | Degree cert, mapped as equivalent |
| 8.3 | **OR** new entrant commitment to complete within 11 months? | Signed commitment, start date + 11mo deadline |

**Key edge case:** Nursing degrees, physiotherapy degrees, and other healthcare qualifications satisfy 8.2. The system must maintain an equivalence mapping.

#### Section 9: Mandatory Certificates & Training (7 questions)
**Scope:** Per-carer — **High-frequency compliance failures happen here**
| Q# | Requirement | Document Type | Renewal Period |
|----|------------|--------------|---------------|
| 9.1 | Manual Handling & People Handling (incl. hoist) | MH+PH cert | **In date** (typically 3 years) |
| 9.2 | Safeguarding of Vulnerable Persons | Safeguarding cert | **Every 3 years** |
| 9.3 | Children First e-learning (HSELand) | HSELand cert | **Every 3 years** |
| 9.4 | Infection Prevention & Control | IPC cert (QQI/HSELand/other) | In date |
| 9.5 | Hand Hygiene training | Training record | In date |
| 9.6 | Dementia Care (if providing dementia care) | Dementia care cert | Conditional |
| 9.7 | GDPR training | Training cert | In date |

#### Section 10: Annual Competency Assessment & Training Plan (8 questions)
**Scope:** Per-carer — **The National Carer Competency Assessment Form**
| Q# | Requirement | What System Must Track |
|----|------------|----------------------|
| 10.1 | Completed National Carer Competency Assessment? | Assessment form on file (Form S 001) |
| 10.2 | Assessor has qualification higher than QQI Level 5? | Assessor credential |
| 10.3 | Competent in all 9 domains? | All 9 domain pass/fail results |
| 10.4 | Training plan exists? | Training plan document |
| 10.5 | Training plan reviewed in last year? | Review date |
| 10.6 | Qualification/learning goals included? | Training plan content |
| 10.7 | Competency development objectives? | Training plan content |
| 10.8 | Mandatory training records tracked? | Training records linkage |

**The 9 competency domains** (from the real National Carer Competency Assessment Form S 001):
1. Client Safety
2. Communications
3. Effective Team Member
4. Personal Hygiene
5. Promoting Continence
6. Nutrition
7. Social, Emotional & Cultural Care
8. General Professional Ethos
9. Pressure Area Care

### 3.2 HIQA (Secondary — Future-Proofing)

HIQA is expected to gain more regulatory power over home care. The system architecture must support adding HIQA compliance standards alongside HSE without architectural changes. This means:
- Compliance rules must be **configurable per framework** (HSE, HIQA, future)
- Each document can satisfy requirements in multiple frameworks
- Scoring/reporting is framework-specific

### 3.3 HSE Compliance Scoring System

| Level | Range | Colour | Action Required |
|-------|-------|--------|----------------|
| Fully Compliant | 100% | Green | None |
| Substantially Compliant | 85–99% | Yellow | Minor corrections, submit documentation |
| Partially Compliant | 50–84% | Orange | Corrective actions required |
| Non-Compliant | 1–49% | Purple | Urgent corrective actions |
| Critically Non-Compliant | 0% | Black | Immediate extensive measures |

- Each question scored individually (max 100%)
- Section score = average of question scores within section
- Overall score = average of all 10 section scores
- All non-compliance findings receive a **red risk rating**

---

## 4. Real Document Analysis

From the 3 sets of redacted real documents provided by Right at Home:

### 4.1 Document Formats Encountered

| Format | Examples | Processing Approach |
|--------|----------|-------------------|
| **PDF (text-based)** | HSELand certs, QQI certs, Police Clearance | Text extraction (pdf-parse) |
| **PDF (scanned/image)** | Competency assessments, some certs | OCR + AI vision |
| **DOCX** | CVs | mammoth/docx parser |
| **PNG/JPG (photos of documents)** | Driving licences, passports, GNIB stamps, car insurance, road tax, public service cards | OCR + AI vision |
| **Handwritten content** | Competency assessment ticks, dates, signatures | AI vision (Claude) |

### 4.2 HSELand Certificate Format (Standardised — High Confidence Parsing)

From real sample — "An Introduction to Children First":
```
Extractable fields:
- Worker name: "Regina Maria do Rey Santos"
- Course title: "An Introduction to Children First"
- Platform: "HSELanD"
- Validity statement: "This certificate will remain valid for 3 years"
- Issue date: "30th June 2023"
- Expiry: calculated (issue date + 3 years = 30th June 2026)
- Work location: "dublin"
- Signed by: "Pat O'Boyle, Assistant National Director"
```

HSELand certs have a **consistent template** — high confidence automated extraction.

### 4.3 Right at Home Internal Certificates (Semi-Standardised)

From real sample — "Patient Moving & Handling":
```
Extractable fields:
- Worker name: "Shiobhan O'Shea"
- Course title: "Patient Moving & Handling"
- Date: "12th April 2024"
- Validity: "Valid through 3 years" (expiry = 12th April 2027)
- Assessor: "Monica Surlemont, QQI Credits level 6"
- Issuer: "Right at Home"
```

Provider-issued certs vary by provider but follow a recognisable pattern.

### 4.4 National Carer Competency Assessment (Handwritten — Complex Parsing)

From real sample — Form S 001, 5 pages:
```
Extractable fields:
- Candidate name: "John Smith" (handwritten)
- Organisation: "Right at Home" (handwritten, abbreviated "R at H")
- Assessor: "ELISA MELGOSA" (handwritten)
- Date completed: "6/3/2026" (handwritten)
- 9 skill domains: each with Pass Yes/No (handwritten tick marks)
- Assessor comments: "Discussed", "Observed", "Discussed/Observed" (handwritten)
- Assessor signatures: handwritten per domain
- Observation dates: handwritten per domain
- Further Training Required: "NO" (handwritten, with tick)
- Specific training requirements: "None needed at the moment" (handwritten)
- IT System Updated: "YES / NO" (circled — handwritten)
```

**This is the hardest document to process** — entirely handwritten with tick marks, signatures, and abbreviated text. Requires Claude vision API for reliable extraction.

### 4.5 Document Classification Challenge

Real-world naming examples from the files:
- `MH + PMH cert_redacted.pdf` — abbreviations
- `HSELAND0 Safeguarding adults at risk of abuse_redacted.pdf` — typo in name
- `NURSE DEGREE instead of QQI_redacted.pdf` — descriptive, not standardised
- `Fit for work (1)_redacted.pdf` — generic name with version
- `services Card Redacted.png` — lowercase, no context

The system must identify document type from **content**, not filename.

### 4.6 Key Edge Cases

1. **Expired certificates** — Children First cert dated 30th June 2023, valid 3 years = expired 30th June 2026 (imminent)
2. **Equivalent qualifications** — Nursing degree satisfies QQI Level 5 requirement
3. **Provisional results** — QQI provisional results (not yet confirmed)
4. **Combined certificates** — "MH + PMH" covers two requirements in one document
5. **Foreign documents** — International Police Clearance in non-English
6. **Multiple documents for one requirement** — Driving: licence + tax + insurance = 3 separate files
7. **Conditional requirements** — Dementia care cert only needed if HSW provides dementia care
8. **Manual Handling only (no People Handling)** — partial compliance for 9.1

---

## 5. System Architecture

### 5.1 Architecture Overview

```
┌─────────────────────────────────────────────────────────────────────┐
│                     CUSTOMER MICROSOFT ENVIRONMENT                  │
│                                                                     │
│  ┌──────────────┐    ┌──────────────┐    ┌──────────────────────┐   │
│  │  SharePoint   │    │   Outlook    │    │     OneTouch         │   │
│  │  (File Store) │    │   (Email)    │    │  (Business Mgmt)     │   │
│  └──────┬───────┘    └──────────────┘    └──────────▲───────────┘   │
│         │                                           │               │
│         │ Microsoft Graph API                       │ Export        │
│         ▼                                           │               │
│  ┌──────────────────────────────────────────────────┴──────────┐    │
│  │                    ZenComplyAI App                           │    │
│  │              (Azure-hosted, Next.js App)                     │    │
│  │                                                              │    │
│  │  ┌─────────────┐  ┌──────────────┐  ┌───────────────────┐   │    │
│  │  │  Document    │  │  Compliance  │  │   Corrective      │   │    │
│  │  │  Processor   │  │  Engine      │  │   Action Register │   │    │
│  │  │             │  │              │  │                   │   │    │
│  │  │  - PDF Parse│  │  - HSE Rules │  │  - Per-doc gaps   │   │    │
│  │  │  - OCR      │  │  - HIQA Rules│  │  - Deadlines      │   │    │
│  │  │  - AI Vision│  │  - Scoring   │  │  - Follow-up      │   │    │
│  │  │  - Classify │  │  - Expiry    │  │  - Audit trail    │   │    │
│  │  └──────┬──────┘  └──────┬───────┘  └──────┬────────────┘   │    │
│  │         │               │                  │                │    │
│  │         ▼               ▼                  ▼                │    │
│  │  ┌──────────────────────────────────────────────────────┐   │    │
│  │  │                   PostgreSQL Database                 │   │    │
│  │  │  (Azure Database for PostgreSQL)                     │   │    │
│  │  │                                                      │   │    │
│  │  │  - Carer profiles          - Compliance scores       │   │    │
│  │  │  - Document metadata       - Corrective actions      │   │    │
│  │  │  - Extracted fields        - Audit logs              │   │    │
│  │  │  - Expiry dates            - Branch/org structure    │   │    │
│  │  └──────────────────────────────────────────────────────┘   │    │
│  │                                                              │    │
│  │  ┌──────────────────────────────────────────────────────┐   │    │
│  │  │                   Reporting & Export                  │   │    │
│  │  │  - HSE Audit Report (mirrors audit tool format)      │   │    │
│  │  │  - Per-carer compliance dashboard                    │   │    │
│  │  │  - Branch-level dashboard                            │   │    │
│  │  │  - Organisation-level dashboard                      │   │    │
│  │  │  - Corrective Action Register export                 │   │    │
│  │  │  - OneTouch-compatible export                        │   │    │
│  │  └──────────────────────────────────────────────────────┘   │    │
│  └──────────────────────────────────────────────────────────────┘    │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
                              │
                              ▼
                   ┌────────────────────┐
                   │  Anthropic Claude  │
                   │  API (External)    │
                   │                    │
                   │  - Vision for OCR  │
                   │  - Document AI     │
                   │  - Classification  │
                   └────────────────────┘
```

### 5.2 Key Architectural Decisions

#### Decision 1: SharePoint as Source of Truth
- **Documents stay in SharePoint.** ZenComplyAI reads them via Microsoft Graph API.
- The app stores **metadata and extracted data** in its own database, never a copy of the original file.
- File references use SharePoint item IDs / drive item paths.
- When a user opens a document for review, it loads from SharePoint directly.

#### Decision 2: Azure-Hosted Next.js Application
- Deployed to **Azure App Service** or **Azure Container Apps** — stays within Microsoft ecosystem.
- Azure AD / Entra ID for authentication (SSO with customer's Microsoft 365).
- Azure Database for PostgreSQL for structured data.
- Optionally deployable as a **Microsoft Teams Tab** for branch manager access.

#### Decision 3: Claude API for Document Intelligence
- **Claude Vision API** for processing images (driving licences, passports, GNIB stamps, handwritten forms).
- **Claude Text API** for classifying document type from content, extracting structured fields, detecting equivalences.
- Documents are sent to Claude API for processing, extracted data is stored locally. The original file remains in SharePoint.
- **Privacy consideration:** Only the minimum necessary content is sent to Claude. PII is processed but not stored by Claude (API data is not used for training per Anthropic's policy). Customer must consent to this processing.

#### Decision 4: Multi-Framework Compliance Engine
- Rules are stored as **configurable compliance framework definitions**, not hardcoded.
- HSE Audit Tool V3.5 is the first framework. HIQA rules can be added without code changes.
- Each document type can satisfy requirements in multiple frameworks.
- Scoring logic follows the specific framework's methodology.

#### Decision 5: Corrective Action Register as First-Class Entity
- When a compliance gap is detected, a **Corrective Action** is automatically created.
- Each action has: gap description, responsible person, deadline, status, evidence of resolution.
- This is not an afterthought — it is a core feature because **the ability to demonstrate action on gaps is what saves providers during audits**.

---

## 6. Data Model

### 6.1 Core Entities

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│   Organisation   │────▶│     Branch      │────▶│     Carer       │
│                 │     │                 │     │  (HSW Profile)  │
│ - name          │     │ - name          │     │ - name          │
│ - hse_contract  │     │ - location      │     │ - start_date    │
│                 │     │ - manager       │     │ - branch_id     │
│                 │     │                 │     │ - employment_   │
│                 │     │                 │     │   status        │
│                 │     │                 │     │ - uses_vehicle  │
│                 │     │                 │     │ - provides_     │
│                 │     │                 │     │   dementia_care │
│                 │     │                 │     │ - lived_abroad  │
│                 │     │                 │     │ - non_eea       │
└─────────────────┘     └─────────────────┘     └────────┬────────┘
                                                         │
                              ┌───────────────────────────┤
                              │                           │
                    ┌─────────▼─────────┐     ┌───────────▼──────────┐
                    │     Document       │     │  ComplianceScore     │
                    │                   │     │                      │
                    │ - sharepoint_id   │     │ - carer_id           │
                    │ - sharepoint_path │     │ - framework (HSE/    │
                    │ - document_type   │     │   HIQA)              │
                    │ - original_name   │     │ - section_number     │
                    │ - file_format     │     │ - question_number    │
                    │ - upload_date     │     │ - score (0-100)      │
                    │ - ai_classified   │     │ - status (compliant/ │
                    │ - confidence      │     │   non-compliant)     │
                    │ - needs_review    │     │ - evidence_doc_id    │
                    │ - is_foreign      │     │ - calculated_at      │
                    │ - is_unreadable   │     │ - overridden_by      │
                    └────────┬──────────┘     └──────────────────────┘
                             │
                   ┌─────────▼─────────┐
                   │  ExtractedField    │
                   │                   │
                   │ - document_id     │
                   │ - field_name      │
                   │ - field_value     │
                   │ - confidence      │
                   │ - source (ocr/    │
                   │   text/vision)    │
                   │ - needs_review    │
                   └───────────────────┘
```

### 6.2 Document Type Enum

Every document the system can recognise, mapped to audit questions it satisfies:

```typescript
enum DocumentType {
  // Section 1-2: Organisation-level policies
  RECRUITMENT_POLICY = 'recruitment_policy',           // 1.1–1.6, 2.1–2.6
  COMPLAINTS_POLICY = 'complaints_policy',             // 3.1–3.9
  COMPLAINTS_LOG = 'complaints_log',                   // 3.7
  EMPLOYEE_CONTRACT_TEMPLATE = 'contract_template',    // 2.6

  // Section 4: Per-carer recruitment
  INTERVIEW_RECORD = 'interview_record',               // 4.1
  CV_CAREER_HISTORY = 'cv_career_history',             // 4.2
  REFERENCE_LETTER = 'reference_letter',               // 4.3
  REFERENCE_PHONE_RECORD = 'reference_phone_record',   // 4.4
  PASSPORT = 'passport',                               // 4.5
  DRIVING_LICENCE = 'driving_licence',                  // 4.5, 4.12
  PUBLIC_SERVICE_CARD = 'public_service_card',          // 4.5
  NATIONAL_ID = 'national_id',                         // 4.5
  GARDA_VETTING = 'garda_vetting',                     // 4.6, 4.7
  POLICE_CLEARANCE_INTERNATIONAL = 'police_clearance', // 4.8
  WORK_PERMIT = 'work_permit',                         // 4.9
  GNIB_CARD = 'gnib_card',                             // 4.9
  EMPLOYMENT_CONTRACT = 'employment_contract',         // 4.10, 4.11
  CAR_TAX = 'car_tax',                                 // 4.12
  CAR_INSURANCE = 'car_insurance',                     // 4.12
  MEDICAL_FITNESS_CERT = 'medical_fitness_cert',       // 4.13

  // Section 5: ID Badge
  ID_BADGE = 'id_badge',                               // 5.1–5.8

  // Section 6: Induction
  INDUCTION_TRAINING_RECORD = 'induction_record',      // 6.1–6.5

  // Section 7: Shadowing
  SHADOWING_RECORD = 'shadowing_record',               // 7.1–7.3

  // Section 8: QQI
  QQI_CERT = 'qqi_cert',                               // 8.1
  QQI_PROVISIONAL_RESULTS = 'qqi_provisional',         // 8.1 (provisional)
  EQUIVALENT_QUALIFICATION = 'equivalent_qual',         // 8.2
  QQI_COMMITMENT_LETTER = 'qqi_commitment',            // 8.3

  // Section 9: Mandatory certs
  MANUAL_HANDLING_CERT = 'manual_handling',             // 9.1
  PEOPLE_HANDLING_CERT = 'people_handling',             // 9.1
  MANUAL_AND_PEOPLE_HANDLING = 'manual_people_handling',// 9.1 (combined)
  SAFEGUARDING_CERT = 'safeguarding',                  // 9.2
  CHILDREN_FIRST_CERT = 'children_first',              // 9.3
  INFECTION_CONTROL_CERT = 'infection_control',         // 9.4
  HAND_HYGIENE_CERT = 'hand_hygiene',                  // 9.5
  DEMENTIA_CARE_CERT = 'dementia_care',                // 9.6
  GDPR_TRAINING_CERT = 'gdpr_training',                // 9.7

  // Section 10: Competency
  COMPETENCY_ASSESSMENT = 'competency_assessment',     // 10.1–10.3
  TRAINING_PLAN = 'training_plan',                     // 10.4–10.8

  // Meta
  UNKNOWN = 'unknown',                                  // Needs manual classification
  UNREADABLE = 'unreadable',                           // Foreign/damaged/illegible
}
```

### 6.3 Compliance Rule Definition

```typescript
interface ComplianceRule {
  id: string;
  framework: 'HSE' | 'HIQA';
  section: number;
  question: number;
  requirement: string;
  audit_question: string;
  specification_ref: string;

  // What satisfies this rule
  required_document_types: DocumentType[];  // OR logic between types
  required_fields: RequiredField[];         // Fields that must be present

  // Expiry logic
  expiry_type: 'none' | 'fixed_years' | 'fixed_months' | 'date_field';
  expiry_years?: number;                    // e.g., 3 for Garda Vetting
  expiry_months?: number;                   // e.g., 24 for ID badge
  expiry_date_field?: string;               // e.g., 'expiry_date' on doc
  warning_days_before_expiry: number;       // e.g., 90 days = yellow warning

  // Conditional logic
  condition?: CarerCondition;               // e.g., 'provides_dementia_care'
  applies_to: 'organisation' | 'carer';

  // Scoring
  scoring_method: 'binary' | 'partial';     // 100% or 0%, vs. partial credit
}

type CarerCondition =
  | 'always'
  | 'uses_vehicle'
  | 'provides_dementia_care'
  | 'lived_abroad_6plus_months'
  | 'non_eea_worker'
  | 'employed_over_3_years'
  | 'new_entrant';
```

### 6.4 Corrective Action Register

```typescript
interface CorrectiveAction {
  id: string;
  carer_id: string;
  branch_id: string;

  // What's wrong
  compliance_rule_id: string;
  gap_description: string;              // Auto-generated from rule
  section_number: number;
  question_number: number;
  risk_rating: 'red';                   // All non-compliance = red per HSE

  // What needs to happen
  required_action: string;              // e.g., "Obtain current Garda Vetting"
  responsible_person: string;
  deadline: Date;

  // Status tracking
  status: 'open' | 'in_progress' | 'resolved' | 'overdue' | 'escalated';
  created_at: Date;
  updated_at: Date;
  resolved_at?: Date;
  resolution_evidence_doc_id?: string;  // Link to document that resolved it

  // Audit trail
  notes: CorrectiveActionNote[];
  status_history: StatusChange[];
}
```

### 6.5 Equivalent Qualification Mapping

```typescript
const QUALIFICATION_EQUIVALENCES: QualificationMapping[] = [
  {
    target_requirement: 'QQI_LEVEL_5_CARE_SKILLS_AND_CARE_OF_OLDER_PERSON',
    equivalent_qualifications: [
      { name: 'Nursing Degree (any)', level: 'degree', country: 'any' },
      { name: 'BSc Nursing', level: 'degree', country: 'IE' },
      { name: 'Physiotherapy Degree', level: 'degree', country: 'any' },
      { name: 'Occupational Therapy Degree', level: 'degree', country: 'any' },
      { name: 'Social Care Degree', level: 'degree', country: 'IE' },
      { name: 'QQI Level 6+ Healthcare', level: 'qqi_6_plus', country: 'IE' },
      // Extensible — providers can add custom mappings
    ],
    audit_section: 8,
    audit_question: 2,
    specification_ref: 'Specification 17.2',
  }
];
```

---

## 7. Document Processing Pipeline

### 7.1 Pipeline Stages

```
SharePoint File
      │
      ▼
┌─────────────────┐
│ 1. INGEST       │  Read file via Graph API
│    - Get metadata│  (name, path, size, modified date, format)
│    - Get content │  (binary for images, text for PDF/DOCX)
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│ 2. CLASSIFY     │  Determine document type
│    - By content │  (not filename — filenames are unreliable)
│    - AI-powered │  Claude classifies from content/image
│    - Confidence │  Score 0-1, flag if < 0.8 for human review
│    - Multi-doc  │  Handle combined docs (MH+PH in one file)
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│ 3. EXTRACT      │  Pull structured fields
│    - Text PDF   │  pdf-parse for text-based PDFs
│    - Image docs │  Claude Vision for images/scans
│    - Handwritten│  Claude Vision for handwritten content
│    - Key fields │  Name, dates, course, validity, signatures
│    - Confidence │  Per-field confidence score
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│ 4. VALIDATE     │  Check extracted data
│    - Date logic │  Is issue date before expiry date?
│    - Expiry calc│  Apply renewal rules (3yr, 24mo, etc.)
│    - Name match │  Does name match carer profile?
│    - Completenes│  Are all required fields present?
│    - Foreign doc│  Flag if language is not English
│    - Duplicates │  Is this a newer version of existing doc?
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│ 5. SCORE        │  Calculate compliance impact
│    - Map to rule│  Which audit questions does this satisfy?
│    - Score calc │  Update per-question, per-section, overall
│    - Gap detect │  Create corrective actions for gaps
│    - Alerts     │  Expiry warnings (90, 60, 30, 0 days)
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│ 6. STORE        │  Persist results
│    - Metadata   │  Document record in PostgreSQL
│    - Fields     │  Extracted fields with confidence
│    - Scores     │  Updated compliance scores
│    - Actions    │  New/updated corrective actions
│    - Audit log  │  Full processing trail
└─────────────────┘
```

### 7.2 Document Classification Prompt Strategy

```
Given a document (text or image), classify it into one of the following types:
[DocumentType enum]

Also extract:
- Person name (if present)
- Issuing organisation
- Date of issue
- Expiry date (explicit or calculated from validity period)
- Course/qualification name
- Certificate/reference number
- Whether the document appears to be in a foreign language
- Whether the document contains handwritten content
- Confidence score (0-1) for the classification

If the document contains multiple certificates or qualifications,
identify each separately.
```

### 7.3 Keyword Identification Strategy (for unnamed files)

Based on the discovery call note about "5 keyword searches to identify documents":

| Document Type | Keywords to Search |
|--------------|-------------------|
| Garda Vetting | "garda", "vetting", "national vetting bureau" |
| Children First | "children first", "hseland", "child protection" |
| Manual Handling | "manual handling", "people handling", "people moving", "hoist" |
| Safeguarding | "safeguarding", "vulnerable persons", "vulnerable adults" |
| QQI | "QQI", "level 5", "care skills", "care of the older person", "FETAC" |
| IPC | "infection", "prevention", "control", "IPC" |
| Competency Assessment | "competency", "assessment", "national carer", "Form S 001" |
| GDPR | "GDPR", "data protection", "general data protection" |
| Driving Licence | "driving", "licence", "license", "NDLS" |
| Police Clearance | "police", "clearance", "criminal record", "certificate of character" |

---

## 8. Integration Architecture

### 8.1 Microsoft Graph API Integration

```
┌────────────────────────────────────────────────────────┐
│                  Microsoft Graph API                    │
│                                                        │
│  Authentication: Azure AD App Registration              │
│  Permissions:                                          │
│    - Files.Read.All (read SharePoint files)            │
│    - Sites.Read.All (access SharePoint sites)          │
│    - User.Read (SSO)                                   │
│                                                        │
│  Endpoints used:                                       │
│    GET /sites/{site-id}/drives                         │
│    GET /drives/{drive-id}/items/{item-id}/content      │
│    GET /drives/{drive-id}/root:/path/to/file:/content  │
│    GET /sites/{site-id}/lists (for metadata)           │
│                                                        │
│  Webhook:                                              │
│    POST /subscriptions (file change notifications)     │
│    → Trigger re-processing when new file uploaded      │
└────────────────────────────────────────────────────────┘
```

### 8.2 SharePoint Folder Structure Convention

Recommended (but system works with any structure):
```
/CarerFiles/
  /{CarerName}/
    /Recruitment/
      - CV.pdf
      - Reference1.pdf
      - Reference2.pdf
      - GardaVetting.pdf
    /Training/
      - ChildrenFirst.pdf
      - ManualHandling.pdf
      - Safeguarding.pdf
    /Driving/
      - Licence.png
      - Insurance.png
      - RoadTax.png
    /Competency/
      - CompetencyAssessment2026.pdf
      - TrainingPlan2026.pdf
```

**Important:** The system must NOT require this structure. It must work with any folder layout and identify documents by content, not location. The above is a recommended convention that improves processing speed.

### 8.3 OneTouch Export

The system must export data in a format compatible with OneTouch BMS import. This requires:
1. **Discovery phase:** Determine OneTouch's import format (CSV, API, or manual)
2. **Export builder:** Generate export files matching OneTouch's expected schema
3. **Field mapping:** Map ZenComplyAI fields to OneTouch fields

> **Action required:** Obtain OneTouch import specification from Right at Home.

### 8.4 HSELand Auto-Sync

HSELand certificates currently auto-update into Right at Home's existing compliance tracker. Options:
1. **Pull from existing tracker:** If the tracker is SharePoint-based, read from it
2. **HSELand API:** Investigate if HSELand provides an API for certificate status (unlikely)
3. **Re-process on detection:** When a new HSELand cert appears in SharePoint, auto-process it

---

## 9. User Interface Design

### 9.1 Role-Based Views

| Role | View | Key Features |
|------|------|-------------|
| **Branch Manager** | Branch Dashboard | All carers in branch, aggregate score, overdue actions, upcoming expiries |
| **Compliance Officer** | Organisation Dashboard | All branches, overall score, audit readiness, corrective action register |
| **Admin** | Carer File View | Single carer's full compliance status, all 10 sections, document list |
| **Auditor** (read-only) | Audit Report View | HSE audit format output, evidence links, scoring breakdown |

### 9.2 Dashboard Hierarchy

```
Organisation Level (Overall Score: 87% — Yellow)
├── Branch: Dublin South (92% — Yellow)
│   ├── Carer: John Smith (100% — Green)
│   ├── Carer: Mary O'Brien (95% — Yellow)  ← 1 expiring cert
│   └── Carer: Ahmed Hassan (82% — Orange)  ← missing police clearance
├── Branch: Wicklow (85% — Yellow)
│   ├── ...
└── Branch: Dun Laoghaire (78% — Orange)
    ├── ...
```

### 9.3 Carer Compliance View (Per-HSW)

Maps directly to the 10 HSE audit sections:

```
┌─────────────────────────────────────────────────────────────┐
│  JOHN SMITH — Home Support Worker                           │
│  Branch: Dublin South | Start Date: 15/03/2023              │
│  Overall Compliance: 85% (Yellow — Substantially Compliant) │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  Section 4: General Recruitment         [92%] ██████████░  │
│  ┌──────────────────────────────────────────────────────┐   │
│  │ ✅ 4.1 Interview record              100%            │   │
│  │ ✅ 4.2 Career history / CV           100%            │   │
│  │ ✅ 4.3 Two written references        100%            │   │
│  │ ✅ 4.4 Reference phone follow-up     100%            │   │
│  │ ✅ 4.5 ID verification (Passport)    100%            │   │
│  │ ✅ 4.6 Garda Vetting (initial)       100%            │   │
│  │ ⚠️ 4.7 Garda Vetting (current)       0%  EXPIRED    │   │
│  │ ✅ 4.8 Police Clearance (Brazil)     100%            │   │
│  │ ✅ 4.9 Work Permit (Stamp 4)         100%            │   │
│  │ ✅ 4.10 Employment Contract          100%            │   │
│  │ ✅ 4.11 Contract signed              100%            │   │
│  │ ✅ 4.12 Driving docs (3/3)           100%            │   │
│  │ ✅ 4.13 Medical fitness cert         100%            │   │
│  └──────────────────────────────────────────────────────┘   │
│                                                             │
│  Section 9: Mandatory Certs             [71%] ███████░░░   │
│  ┌──────────────────────────────────────────────────────┐   │
│  │ ✅ 9.1 Manual Handling + People Handling  100%       │   │
│  │ ✅ 9.2 Safeguarding                      100%       │   │
│  │ ❌ 9.3 Children First                      0%  EXPIRED│   │
│  │ ✅ 9.4 Infection Control                 100%       │   │
│  │ ✅ 9.5 Hand Hygiene                      100%       │   │
│  │ ⬜ 9.6 Dementia Care                     N/A        │   │
│  │ ❌ 9.7 GDPR Training                      0%  MISSING│   │
│  └──────────────────────────────────────────────────────┘   │
│                                                             │
│  ... (all 10 sections)                                      │
│                                                             │
│  CORRECTIVE ACTIONS (2 open)                                │
│  ┌──────────────────────────────────────────────────────┐   │
│  │ 🔴 Renew Garda Vetting — Due: 15/04/2026            │   │
│  │    Status: In Progress | Assigned: Branch Manager    │   │
│  │                                                      │   │
│  │ 🔴 Complete Children First on HSELand — Due: ASAP    │   │
│  │    Status: Open | Assigned: John Smith               │   │
│  └──────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
```

### 9.4 Audit Report Export

Must mirror the exact format of the HSE Audit Tool output:
- Overall compliance percentage
- 10 sections with individual scores
- Per-question breakdown with:
  - Compliance percentage
  - How score was determined
  - Relevant specification reference
  - Compliant / Non-compliant judgement
  - Risk rating
- Corrective Action Register with deadlines

---

## 10. Security & Data Protection

### 10.1 Data Classification

| Data Type | Classification | Storage | Notes |
|-----------|---------------|---------|-------|
| Original documents | **Do not store** | SharePoint only | Referenced by ID |
| Extracted PII (names, dates) | Sensitive | Encrypted at rest (AES-256) | Azure PostgreSQL encryption |
| Compliance scores | Business confidential | PostgreSQL | Per-carer, per-branch |
| Corrective actions | Business confidential | PostgreSQL | Audit trail preserved |
| AI processing logs | Operational | PostgreSQL | No PII in logs |

### 10.2 GDPR Compliance

- Data processing agreement required with customer
- Lawful basis: legitimate interest (compliance with HSE contract obligations)
- Data minimisation: only extract fields needed for compliance checking
- Right to erasure: carer data can be purged (with compliance record archival)
- Anthropic API: data sent for processing is not used for training (per API terms)
- DPIA already drafted (see docs/DPIA.md)

### 10.3 Authentication & Authorisation

- Azure AD / Entra ID SSO — no separate password management
- Role-based access: Organisation Admin, Branch Manager, Viewer
- Branch-level data isolation (branch managers see only their branch)
- Audit log of all access and actions

---

## 11. Product Roadmap

### Phase 1: Foundation (Weeks 1–4)
**Goal:** Core data model, SharePoint integration, document processing pipeline

- [ ] Azure AD app registration + Graph API integration
- [ ] PostgreSQL database schema (all entities from Section 6)
- [ ] SharePoint file browser — list/navigate carer folders
- [ ] Document ingestion pipeline (read files via Graph API)
- [ ] Claude-powered document classification (all DocumentType values)
- [ ] Claude-powered field extraction (names, dates, courses, validity)
- [ ] Basic carer profile management (CRUD)
- [ ] Branch/organisation hierarchy

### Phase 2: Compliance Engine (Weeks 5–8)
**Goal:** Map documents to HSE audit questions, calculate scores

- [ ] Compliance rule definitions (all 50+ HSE audit questions)
- [ ] Expiry calculation engine (3-year, 24-month, custom rules)
- [ ] Conditional rule logic (vehicle use, dementia care, lived abroad, etc.)
- [ ] Per-carer compliance scoring (all 10 sections)
- [ ] Per-branch aggregate scoring
- [ ] Organisation-level scoring
- [ ] HSE 5-tier colour coding (Green/Yellow/Orange/Purple/Black)
- [ ] Equivalent qualification mapping (nursing degree = QQI L5)
- [ ] QQI OR-logic handling (8.1 OR 8.2 OR 8.3)

### Phase 3: Dashboards & Alerts (Weeks 9–12)
**Goal:** Branch manager and compliance officer views, expiry alerts

- [ ] Organisation dashboard (all branches, overall score)
- [ ] Branch dashboard (all carers in branch, branch score)
- [ ] Carer compliance view (10-section breakdown, document list)
- [ ] Expiry warning system (90/60/30/0 day alerts)
- [ ] Email notifications for upcoming expiries
- [ ] Document review queue (low-confidence AI extractions)
- [ ] Manual override capability (compliance officer can adjust scores with justification)

### Phase 4: Corrective Action Register (Weeks 13–16)
**Goal:** Gap tracking, action assignment, audit defence

- [ ] Auto-creation of corrective actions from compliance gaps
- [ ] Action assignment (person, deadline)
- [ ] Status workflow (open → in progress → resolved)
- [ ] Resolution evidence linking (attach document that resolves gap)
- [ ] Overdue escalation logic
- [ ] Corrective action history / audit trail
- [ ] Corrective Action Register export (for HSE submission)

### Phase 5: Reporting & Export (Weeks 17–20)
**Goal:** HSE audit report generation, OneTouch export

- [ ] HSE Audit Report generator (mirrors exact audit tool format)
- [ ] Per-carer audit-ready file summary
- [ ] OneTouch-compatible export
- [ ] Excel export (per-branch, per-carer, organisation)
- [ ] PDF export (audit report, corrective action register)
- [ ] Scheduled report generation (monthly compliance snapshot)

### Phase 6: Advanced Features (Weeks 21–24)
**Goal:** Image OCR refinement, handwriting, foreign document handling

- [ ] Enhanced image processing (driving licences, passports, GNIB)
- [ ] Handwritten document processing (competency assessments)
- [ ] Foreign document detection and flagging
- [ ] Document naming normalisation suggestions
- [ ] Duplicate document detection
- [ ] Bulk re-processing (when new rules are added)
- [ ] HIQA compliance framework (parallel to HSE)

### Phase 7: Enterprise Features (Weeks 25+)
**Goal:** Multi-tenant, Teams integration, advanced automation

- [ ] Multi-tenant architecture (multiple providers on one instance)
- [ ] Microsoft Teams Tab integration
- [ ] SharePoint webhook for real-time file change detection
- [ ] HSELand certificate auto-detection
- [ ] Automated monthly compliance report emails
- [ ] Branch comparison / benchmarking
- [ ] Predictive analytics (which carers will fall non-compliant next month?)
- [ ] API for third-party integrations

---

## 12. Technology Stack (Revised)

| Layer | Technology | Rationale |
|-------|-----------|-----------|
| **Frontend** | Next.js 16 (App Router) | Already in use, excellent for SSR |
| **Styling** | Tailwind CSS 4 + shadcn/ui | Already in use, accessible |
| **Backend** | Next.js API Routes + Server Actions | Unified deployment |
| **Database** | Azure Database for PostgreSQL | Microsoft ecosystem, structured data |
| **ORM** | Prisma | Type-safe, excellent PostgreSQL support |
| **Auth** | Azure AD / Entra ID (via NextAuth/Auth.js) | SSO with customer's M365 |
| **File Access** | Microsoft Graph API (@microsoft/microsoft-graph-client) | SharePoint integration |
| **AI** | Anthropic Claude API (Vision + Text) | Document classification, OCR, extraction |
| **Hosting** | Azure App Service or Azure Container Apps | Microsoft ecosystem |
| **Email** | Microsoft Graph API (mail) or Azure Communication Services | Expiry alerts |
| **Export** | jsPDF, xlsx (already in use) | PDF and Excel generation |
| **Monitoring** | Azure Application Insights | Performance, errors, usage |

---

## 13. Key Risks & Mitigations

| Risk | Impact | Mitigation |
|------|--------|-----------|
| Claude API accuracy on handwritten docs | Missed dates/ticks = wrong compliance score | Confidence scoring + human review queue for low-confidence extractions |
| SharePoint API rate limits | Slow processing for large providers | Batch processing, caching, incremental sync |
| Customer data sensitivity | PII sent to Claude API | Anthropic API terms (no training on API data), data minimisation, customer consent |
| OneTouch export format unknown | Cannot deliver export feature | Early discovery with Right at Home to get OneTouch import spec |
| HIQA standards not yet defined | Cannot build HIQA module | Architecture supports pluggable frameworks; build when specs available |
| Multiple document formats | Inconsistent extraction quality | Format-specific parsers + AI fallback; human review for edge cases |
| Naming convention chaos | Classification relies on content not names | AI-powered classification by content; recommend naming conventions |
| Equivalent qualification edge cases | Wrong QQI compliance assessment | Extensible equivalence mapping; human override capability |

---

## 14. Success Metrics

| Metric | Current State | Target |
|--------|--------------|--------|
| Time to audit one carer file | 45 minutes | 5 minutes |
| Document classification accuracy | N/A (manual) | >95% |
| Field extraction accuracy | N/A (manual) | >90% (with human review for <80% confidence) |
| Compliance score calculation | Manual, quarterly | Automated, real-time |
| Expiry detection | Manual, error-prone | Automated, 90-day advance warning |
| Corrective action tracking | No system | Full workflow with audit trail |
| Audit preparation time | Days | Hours |
| HSE audit score improvement | Variable | Consistently >85% (Yellow or better) |

---

## 15. Open Questions (Require Customer Input)

1. **OneTouch import format:** What format does OneTouch accept for data import? CSV? API? Manual entry only?
2. **HSELand integration:** How do HSELand certs currently auto-update? What system receives them?
3. **SharePoint structure:** What is the current folder structure for carer files? Per-carer folders? Flat?
4. **Branch count:** How many branches? How many carers per branch? (Sizing for database and API)
5. **ID Badge process:** Are ID badge photos stored digitally? What format?
6. **Shadowing records:** Are shadowing forms digital or paper? If paper, scanned to SharePoint?
7. **Training plans:** Is there a standard training plan template, or does each branch create their own?
8. **Access roles:** Who needs access? Branch managers only? HR? Directors?
9. **HIQA timeline:** When is HIQA expected to gain more regulatory power? What standards will they enforce?
10. **Consent for AI processing:** Has Right at Home's data protection officer approved sending document content to an external AI API for processing?

---

## Appendix A: HSE Specification References

| Specification | Topic |
|--------------|-------|
| 4.3–4.6 | Complaints |
| 8.1 | Policies and Procedures |
| 10.1, 10.3 | Safeguarding and Protection |
| 11.3, 11.4 | Security of the Home (ID Badges) |
| 14.1, 14.2 | Governance and Accountability |
| 16.1 | Recruitment |
| 17.1–17.8 | Training and Development |
| 18.1 | Supervision of Staff |
| 19.3, 19.4 | Health and Safety |
| 23.1 | Confidentiality |

## Appendix B: File Locations

| Resource | Path |
|----------|------|
| HSE Audit Tool PDF | `C:\Users\chank\OneDrive\...\Sent by RightAtHome\Audit Tool 5th of March 2026 V.3.5.pdf` |
| Redacted carer files (set 1) | `...\Sent by RightAtHome\Redacted\Redacted\` |
| Redacted carer files (set 2) | `...\Sent by RightAtHome\Redacted2\Redacted 2\` |
| Redacted carer files (set 3) | `...\Sent by RightAtHome\Redacted3\Redacted 3\` |
| Existing codebase | `C:\Users\chank\ai-projects\zencomplyai\` |
| DPIA | `docs/DPIA.md` |
| ROPA | `docs/ROPA.md` |
