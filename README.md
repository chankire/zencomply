# AuditReady - Healthcare Compliance Automation

AI-powered compliance audit automation for Irish healthcare providers. Reduce audit time from **45 minutes to 5 minutes** per carer file.

## Features

- **AI Document Analysis**: Upload DOCX/PDF compliance documents and let Claude AI extract key information
- **Compliance Dashboard**: Visual overview of carer compliance status (Green/Yellow/Red)
- **HIQA 2025-2026 Ready**: Built for upcoming home support regulations
- **Export Reports**: Generate audit-ready Excel and PDF reports

## Quick Start

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Set up environment variables**
   ```bash
   cp .env.local.example .env.local
   # Add your Anthropic API key to .env.local
   ```

3. **Run development server**
   ```bash
   npm run dev
   ```

4. **Open in browser**
   - Visit http://localhost:3000
   - Click "Load Demo Data" to see the compliance dashboard in action

## Demo Scenario

The demo data includes 8 documents across 4 carers:

| Carer | Status | Issue |
|-------|--------|-------|
| Patricia Brennan | NON-COMPLIANT | Fire Safety expired, Garda Vetting expiring in 3 days |
| Declan Walsh | WARNING | First Aid recently renewed, monitoring |
| Niamh O'Reilly | COMPLIANT | All documents current |
| Thomas Connolly | COMPLIANT | All documents current |

## Tech Stack

- **Framework**: Next.js 14+ with App Router
- **Language**: TypeScript (strict mode)
- **Styling**: Tailwind CSS + shadcn/ui
- **AI**: Claude API (Sonnet 4)
- **Storage**: localStorage (MVP - PostgreSQL coming)

## Project Structure

```
src/
├── app/                    # Next.js App Router
│   ├── page.tsx            # Upload interface
│   ├── dashboard/page.tsx  # Compliance dashboard
│   └── api/analyze/        # Document analysis API
├── components/
│   ├── ui/                 # shadcn/ui components
│   ├── upload/             # Upload zone, file list
│   ├── dashboard/          # Metrics, carer cards, tables
│   └── export/             # Export button
├── lib/
│   ├── claude.ts           # Claude API integration
│   ├── compliance-rules.ts # HIQA compliance logic
│   ├── storage.ts          # localStorage abstraction
│   ├── export.ts           # Excel/PDF generation
│   └── demo-data.ts        # Pre-loaded demo data
└── types/                  # TypeScript interfaces
```

## Deployment

Deploy to Vercel:

1. Push to GitHub
2. Import to Vercel
3. Add `ANTHROPIC_API_KEY` environment variable
4. Deploy

## HIQA 2025-2026 Compliance

This platform is designed to help healthcare providers meet:

- **Nursing Home Regulations (March 2025)**: Staff qualification tracking
- **Home Support Services Standards**: Coming 2025/2026 with licensing requirements
- **Safeguarding requirements**: Vulnerable adults training tracking
- **Garda Vetting**: 3-year re-vetting cycle monitoring

## Document Types Supported

- Garda Vetting Disclosures
- Training Certificates (Fire Safety, First Aid, Manual Handling, etc.)
- Safeguarding Training
- Professional Insurance
- Medication Management
- Infection Control

---

Built with AI-powered compliance automation for Irish healthcare.
