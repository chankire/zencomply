# ZenComplyAI

Enterprise compliance automation for Irish home care providers (HSE & HIQA).
Built by Zenchise Limited. First customer: Right at Home.

## What This Product Does

Accepts carer documents via drag-and-drop upload, uses Claude AI to classify and extract key fields (names, dates, expiry, qualifications), scores compliance against the HSE Audit Tool (V3.5, 10 sections, 50+ questions), and surfaces gaps with a Corrective Action Register. Goal: reduce per-carer audit from 45 minutes to 5 minutes.

## Current Deployment State

- **Live URL:** https://zencomplyai.vercel.app
- **Hosting:** Vercel (serverless, 60s function timeout limit)
- **Database:** localStorage with AES-256-GCM encryption (PostgreSQL/Prisma planned post-first-contract)
- **Auth:** Demo credentials only — `admin@zencomplyai.com` / `ZenComply2025`
- **File handling:** Drag-and-drop upload (SharePoint/Graph API integration deferred post-sale)
- **File preview:** In-memory module-level Map (`src/lib/file-store.ts`) — survives Next.js client navigation, cleared on page refresh (intentional: GDPR data minimisation)

## Tech Stack

- **Framework:** Next.js 16 (App Router), TypeScript (strict)
- **Styling:** Tailwind CSS 4 + shadcn/ui + Radix UI
- **Animations:** Framer Motion
- **AI:** Anthropic Claude API — Vision for images (PNG/JPG), native Document API for PDFs, text API for DOCX
- **DOCX parsing:** mammoth (in `serverExternalPackages` in next.config.ts)
- **Export:** jsPDF (custom table rendering — no autotable plugin), xlsx (4-sheet workbook)
- **Storage:** localStorage (AES-256-GCM encrypted via `src/lib/storage.ts`)
- **File preview:** In-memory Map (`src/lib/file-store.ts`) — session only, not persisted

## Planned (Post-Sale) Architecture

- **Database:** PostgreSQL (Azure-hosted) via Prisma ORM
- **Auth:** Azure AD / Entra ID (SSO with customer's Microsoft 365)
- **File Access:** Microsoft Graph API (SharePoint — files never leave customer environment)
- **Hosting:** Azure App Service / Azure Container Apps

## Document Upload Pipeline

```
User uploads file
  → DropZone.tsx compresses images (Canvas API, max 1600px, JPEG 0.85)
  → POST /api/analyze (route.ts)
      → PDF  → Claude native Document API (analyzeDocumentPDF)
               fallback to filename-based classification if Claude rejects
      → PNG/JPG → Claude Vision API (analyzeDocument) — use file.type not extension
      → DOCX → mammoth text extraction → Claude text API
  → ExtractedDocument stored in localStorage
  → File stored in file-store Map for preview (session only)
  → Dashboard recomputes HSE scores from documents
```

**Critical:** Always use `file.type` (not filename extension) to determine MIME type for images.
DropZone compresses PNG→JPEG via Canvas but keeps the original `.png` filename — so extension is unreliable.

## HSE Compliance Scoring

| Level | Range | Colour |
|-------|-------|--------|
| Fully Compliant | 100% | Green |
| Substantially Compliant | 85–99% | Yellow |
| Partially Compliant | 50–84% | Orange |
| Non-Compliant | 1–49% | Purple |
| Critically Non-Compliant | 0% | Black |

All 10 HSE audit sections mapped 1:1 — see `src/lib/hse-sections.ts` and `docs/ARCHITECTURE.md`.

## Key Source Files

| File | Purpose |
|------|---------|
| `src/types/index.ts` | All types: DocumentType (35+), HSETier, HSESectionScore, Carer, CarerConditions, CorrectiveAction |
| `src/lib/hse-sections.ts` | Pure data: 10 HSE sections, questions, required doc types, expiry rules, conditional flags |
| `src/lib/compliance-rules.ts` | Rules engine: section scoring, tier calculation, corrective action generation, compliance summary |
| `src/lib/claude.ts` | Claude API calls: analyzeDocument (vision), analyzeDocumentPDF (native doc API), EXTRACTION_PROMPT |
| `src/lib/storage.ts` | Encrypted localStorage: carers, documents, corrective actions |
| `src/lib/file-store.ts` | In-memory file store for document preview (module-level Map, session only) |
| `src/lib/export.ts` | jsPDF + xlsx exports: HSE Audit Report PDF, HSE Excel, Standard PDF/Excel |
| `src/lib/demo-data.ts` | 5 demo carers at green/yellow/orange/purple/black tiers with relative dates |
| `src/app/api/analyze/route.ts` | Upload API endpoint — handles PDF/image/DOCX routing to correct Claude method |
| `src/app/page.tsx` | Upload page — drag/drop, demo data loader, data conflict dialog |
| `src/app/dashboard/page.tsx` | Dashboard — tabbed: Overview / Carers / Corrective Actions |
| `src/components/dashboard/HSEOverview.tsx` | Org-level HSE tier + section bars |
| `src/components/dashboard/HSESectionCard.tsx` | Per-section accordion with question Y/N indicators |
| `src/components/dashboard/CarerComplianceView.tsx` | Per-carer 10-section breakdown + document list + preview modal |
| `src/components/dashboard/CorrectiveActionRegister.tsx` | Filterable action register with status workflow |
| `src/components/upload/DropZone.tsx` | Drag/drop with client-side image compression |
| `src/components/export/ExportButton.tsx` | Export dropdown (HSE PDF, HSE Excel, Standard PDF, Standard Excel) |

## Fraud Detection

Claude returns `fraudRiskLevel: 'none' | 'high'` and `fraudRiskFlags: string[]` for each document.
Only flag glaringly obvious cases (pixel artefacts, inconsistent fonts, impossible dates).
High-risk documents show an amber warning panel in `CarerComplianceView` — never block processing.

## Export Formats

- **HSE Audit Report (PDF):** Dark header, tier badge, metric boxes, per-carer 10-section bars, corrective action register. Stacked row layout (not 4-column) for corrective actions to prevent text overlap.
- **HSE Audit Report (Excel):** 4 sheets — Executive Summary, Carer Compliance, Corrective Actions, Document Inventory.
- **Standard PDF/Excel:** Simpler summary versions.
- Default `organizationName` is `'ZenComplyAI'` in ExportButton.

## Key Architectural Constraints

1. **Document classification by content, not filename.** Filenames are unreliable.
2. **Multi-framework compliance engine.** HSE is primary, HIQA rules addable without code changes.
3. **Corrective Action Register is a first-class entity**, not an afterthought.
4. **All 10 HSE audit sections must be mapped 1:1** — see `src/lib/hse-sections.ts`.
5. **Image support required** — driving licences, passports, GNIB stamps arrive as PNG/JPG.
6. **Handwritten document support** — National Carer Competency Assessment is handwritten.
7. **Files are never persisted** — only metadata and extracted fields stored. Original files in-memory only (GDPR data minimisation).

## Known `any` Type Exception

`src/lib/claude.ts` — `analyzeDocumentPDF()` uses `const content: any[]` to bypass an Anthropic SDK TypeScript overload limitation with the native document API. This is the only permitted `any` in the codebase. The `// eslint-disable-next-line @typescript-eslint/no-explicit-any` comment must be retained.

## Running the Project

```bash
npm install
npm run dev        # Development server on localhost:3000
npm run build      # Production build
npm run lint       # ESLint
```

## Key Documents

- `docs/ARCHITECTURE.md` — Full product architecture, data model, pipeline, roadmap
- `docs/DPIA.md` — Data Protection Impact Assessment
- `docs/ROPA.md` — Record of Processing Activities
- `docs/IRISH_COMPLIANCE_CHECKLIST.md` — Irish regulatory compliance checklist

## Coding Conventions

- TypeScript strict mode. No `any` types (except the one documented exception above).
- Server components by default, client components only when needed (`'use client'`).
- All compliance rules are data-driven (in `hse-sections.ts`), not hardcoded in components.
- API routes in `src/app/api/`. Business logic in `src/lib/`.
- Never store original documents — only metadata and extracted fields.
- All PII encrypted at rest (AES-256-GCM in localStorage).
- Export dropdown must have explicit `bg-white border shadow-lg` — CSS variables for `bg-popover` do not resolve correctly in production.

## Do NOT

- Store file copies in localStorage or any persistent store
- Hardcode compliance rules in UI components
- Skip confidence scoring on AI extractions
- Send unnecessary PII to Claude API
- Use `any` types in TypeScript (except the documented PDF API exception)
- Create compliance reports that don't match the exact HSE audit tool format
- Use filename extension to determine image MIME type (use `file.type`)
- Add "Right at Home", "AuditReady", or "HIQA" branding — this product is ZenComplyAI / HSE

## Deferred (Post-Sale)

- PostgreSQL / Prisma database
- SharePoint / Microsoft Graph API integration
- Azure AD / Entra ID SSO
- Multi-tenant architecture
- Real-time notifications / expiry email alerts
- Corrective action email workflow
- Multi-branch / org hierarchy dashboard
- HIQA compliance framework

---

## Commercial Strategy

**First customer:** Right at Home Ireland (franchise home care provider, ~2,000 carers nationally across ~60 branches). Director is both customer #1 and the door-opener to the wider Irish home care industry.

**Pilot deal for Right at Home:** €299/month flat for first 6 months + €1,500–€2,500 one-time onboarding fee. After 6 months, migrate to annual per-carer pricing.

**Full pricing model — Annual per-carer licence:**

| Tier | Carers | Annual per carer | Annual Total |
|------|--------|-----------------|--------------|
| Pilot | Up to 50 | €60/carer/year | €3,000 max |
| Growth | 51–200 | €48/carer/year | up to €9,600 |
| Scale | 201–500 | €36/carer/year | up to €18,000 |
| National | 500+ | €28/carer/year | negotiated |

**Why annual (not monthly):** HSE audits are annual. Monthly billing creates "why am I paying this month, nothing happened" objections. Annual aligns with their budget cycle.

**Why per-carer (not flat fee):** Revenue grows automatically as the customer hires more carers.

**Planned add-ons (introduce post-pilot):**
- Expiry alert emails: +€99/month (introduce Month 2)
- Corrective action email workflow: +€149/month (Month 4)
- Multi-branch rollout: +€500 setup/branch (Month 3)
- HSE Inspector-ready report pack: €299/audit prep season
- HIQA framework module: +€2,000/year
- SharePoint / API integration: €3,000–€5,000 setup (Year 2)

**Target expansion:** Home Instead, Bluebird Care, Comfort Keepers, private home care agencies in Meath/Dublin. All operate under the same HSE framework — same product, no changes needed.

**Strategy:** Get Right at Home live → build joint case study → ask director for 3 warm introductions → price everyone else at full rate. Right at Home gets founder rate for life.
