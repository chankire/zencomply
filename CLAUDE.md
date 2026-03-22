# ZenComplyAI

Enterprise compliance automation for Irish home care providers (HSE & HIQA).
Built by Zenchise Limited. First customer: Right at Home.

## What This Product Does

Reads carer documents from SharePoint, uses AI to classify and extract key fields (names, dates, expiry, qualifications), scores compliance against the HSE Audit Tool (V3.5, 10 sections, 50+ questions), and surfaces gaps with a Corrective Action Register. Goal: reduce per-carer audit from 45 minutes to 5 minutes.

## Tech Stack

- **Framework:** Next.js 16 (App Router), TypeScript (strict)
- **Styling:** Tailwind CSS 4 + shadcn/ui + Radix UI
- **Database:** PostgreSQL (Azure-hosted) via Prisma ORM (migration from localStorage in progress)
- **Auth:** Azure AD / Entra ID (SSO with customer's Microsoft 365)
- **File Access:** Microsoft Graph API (SharePoint — files never leave customer environment)
- **AI:** Anthropic Claude API (Vision + Text) for document classification, OCR, field extraction
- **Hosting:** Azure App Service / Azure Container Apps
- **Export:** jsPDF, xlsx

## Key Architectural Constraints

1. **Files stay in SharePoint.** We store metadata and extracted data, never file copies.
2. **Document classification by content, not filename.** Filenames are unreliable.
3. **Multi-framework compliance engine.** HSE is primary, HIQA rules addable without code changes.
4. **Corrective Action Register is a first-class entity**, not an afterthought.
5. **All 10 HSE audit sections must be mapped 1:1** — see docs/ARCHITECTURE.md Section 3.
6. **Image support required** — driving licences, passports, GNIB stamps arrive as PNG/JPG.
7. **Handwritten document support** — National Carer Competency Assessment is handwritten.

## Key Documents

- `docs/ARCHITECTURE.md` — Full product architecture, data model, pipeline, roadmap (1,083 lines)
- `docs/DPIA.md` — Data Protection Impact Assessment
- `docs/ROPA.md` — Record of Processing Activities
- `docs/IRISH_COMPLIANCE_CHECKLIST.md` — Irish regulatory compliance checklist

## HSE Compliance Scoring

| Level | Range | Colour |
|-------|-------|--------|
| Fully Compliant | 100% | Green |
| Substantially Compliant | 85–99% | Yellow |
| Partially Compliant | 50–84% | Orange |
| Non-Compliant | 1–49% | Purple |
| Critically Non-Compliant | 0% | Black |

## Running the Project

```bash
npm install
npm run dev        # Development server on localhost:3000
npm run build      # Production build
npm run lint       # ESLint
```

## Coding Conventions

- Use TypeScript strict mode. No `any` types.
- Use server components by default, client components only when needed.
- All compliance rules are data-driven (configurable), not hardcoded in components.
- API routes in `src/app/api/`. Business logic in `src/lib/`.
- Use Prisma for all database access (when migrated from localStorage).
- Never store original documents — only metadata and extracted fields.
- All PII encrypted at rest.

## Do NOT

- Store file copies outside SharePoint
- Hardcode compliance rules in UI components
- Skip confidence scoring on AI extractions
- Send unnecessary PII to Claude API
- Use `any` types in TypeScript
- Create compliance reports that don't match the exact HSE audit tool format
