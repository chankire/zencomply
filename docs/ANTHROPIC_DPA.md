# Anthropic Data Processing Agreement (DPA) - Implementation Notes

## Overview

AuditReady uses the Anthropic Claude API to process healthcare compliance documents. Under GDPR Article 28, this constitutes third-party data processing and requires a Data Processing Agreement (DPA).

## GDPR Article 28 Requirements

**Data Controller:** Your organization (when you deploy AuditReady)
**Data Processor:** Anthropic PBC
**Sub-Processors:** May include cloud infrastructure providers (AWS, GCP)

## Current DPA Status

### For Demo/Testing Use:
✅ Anthropic's standard API Terms of Service include basic data processing terms
✅ Suitable for demonstration and testing with synthetic/sample data
❌ **NOT sufficient for production use with real personal data**

### For Production Use:
⚠️ **REQUIRED:** Execute a formal Data Processing Agreement with Anthropic before processing real personal data.

## How to Obtain Anthropic DPA

### Option 1: Anthropic Trust Center (Recommended for Enterprise)
1. Visit: https://trust.anthropic.com/
2. Navigate to "Data Processing Agreement"
3. Download the standard DPA template
4. Execute the agreement (typically requires Enterprise tier)

### Option 2: API Terms Review
1. Review Anthropic's API Terms: https://www.anthropic.com/legal/commercial-terms
2. Review Privacy Policy: https://www.anthropic.com/privacy
3. For production use, contact Anthropic to execute a formal DPA

### Option 3: Contact Anthropic Sales
For organizations requiring GDPR compliance:
- Email: sales@anthropic.com
- Request: Formal DPA for GDPR Article 28 compliance
- Provide: Your organization details, use case, data volume

## Data Processing Details

### What Data is Sent to Anthropic?

**Document Analysis Endpoint (`/api/analyze`):**
- Document text content (max 4000 characters - data minimization applied)
- Document metadata (file name, file type)
- **NOT sent:** User identity, organization identity, IP addresses
- **NOT sent:** Full document if >4000 characters (truncated)

### Data Minimization Implementation

See `src/lib/claude.ts` for implementation:
```typescript
// Limit text sent to Claude to reduce data exposure
const MAX_TEXT_LENGTH = 4000;
if (documentText.length > MAX_TEXT_LENGTH) {
  documentText = documentText.substring(0, MAX_TEXT_LENGTH);
}
```

### Pattern Redaction (Recommended)

Consider implementing pattern-based redaction before sending to Claude:
- PPS numbers (Irish social security): `\d{7}[A-Z]{1,2}`
- Phone numbers: `(\+353|0)\d{9}`
- Email addresses: `\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b`

## Anthropic's Data Retention Policy

Per Anthropic's privacy policy (as of December 2024):
- **API request logs:** Retained for 30 days for abuse prevention
- **After 30 days:** API request logs are permanently deleted
- **Training data:** Anthropic does NOT use customer API data for model training (unless explicitly opted in)

## Key DPA Clauses for Healthcare Data

When negotiating your DPA with Anthropic, ensure it includes:

### 1. Data Protection Obligations (GDPR Article 28(3))
- ✅ Process data only on documented instructions
- ✅ Ensure confidentiality of processing personnel
- ✅ Implement appropriate technical and organizational measures
- ✅ Respect conditions for sub-processor engagement
- ✅ Assist with data subject rights requests
- ✅ Assist with data breach notifications
- ✅ Delete or return data after service termination

### 2. Technical and Organizational Measures (Article 32)
- ✅ Encryption in transit (HTTPS/TLS)
- ✅ Encryption at rest
- ✅ Access controls and authentication
- ✅ Regular security testing
- ✅ Incident response procedures

### 3. Sub-Processor Management
- List of authorized sub-processors (AWS, GCP, etc.)
- Notification mechanism for sub-processor changes
- Right to object to sub-processor changes

### 4. Data Breach Notification (Article 33)
- Anthropic must notify you of data breaches without undue delay
- Breach notification timeline (typically 24-72 hours)
- Information to be provided in breach notification

### 5. Audits and Inspections (Article 28(3)(h))
- Right to audit Anthropic's processing activities
- SOC 2 Type II reports (Anthropic publishes these)
- ISO 27001 certification

### 6. International Data Transfers
- **Location:** Anthropic processes data primarily in US (AWS us-east-1)
- **Transfer mechanism:** Standard Contractual Clauses (SCCs) if transferring data from EU/EEA
- **Alternative:** Use Anthropic's EU region if available (check with Anthropic)

## Irish Data Protection Considerations

### Data Protection Commission (DPC) Requirements
- Irish organizations must report high-risk processing to DPC
- Healthcare data processing requires DPIA (see `docs/DPIA.md`)
- Special category data (Garda Vetting) requires explicit consent

### Lawful Basis for Transfer to Third Country (US)
Since Anthropic is a US company:
1. **Standard Contractual Clauses (SCCs):** Required for EU→US transfers
2. **Adequacy decision:** No EU-US adequacy decision currently in force (post-Schrems II)
3. **Additional safeguards:** Consider supplementary measures (encryption, data minimization)

## Verification Checklist

Before going to production with real personal data:

- [ ] Executed formal DPA with Anthropic
- [ ] Reviewed and approved Anthropic's sub-processor list
- [ ] Confirmed data retention period (30 days max)
- [ ] Verified encryption in transit and at rest
- [ ] Documented lawful basis for international transfer (SCCs)
- [ ] Completed DPIA for high-risk processing (see `docs/DPIA.md`)
- [ ] Updated privacy notice to inform data subjects of Anthropic processing
- [ ] Implemented data minimization (max 4000 chars)
- [ ] Considered pattern redaction for sensitive identifiers
- [ ] Tested data subject rights procedures (SAR, erasure, etc.)

## Alternative: Self-Hosted AI Models

To avoid third-party processing entirely, consider:
1. **Self-hosted LLMs:** Llama 2, Mistral, Claude Code (if available for self-hosting)
2. **On-premise inference:** Run models on your own infrastructure
3. **EU-based AI providers:** Choose providers with EU data residency

**Trade-offs:**
- Higher infrastructure costs
- Lower accuracy than Claude
- Requires ML expertise
- No GDPR Article 28 concerns

## Resources

### Anthropic Documentation
- API Terms: https://www.anthropic.com/legal/commercial-terms
- Privacy Policy: https://www.anthropic.com/privacy
- Trust Center: https://trust.anthropic.com/
- Security Overview: https://www.anthropic.com/security

### GDPR Resources
- GDPR Full Text: https://gdpr-info.eu/
- Article 28 (Processor): https://gdpr-info.eu/art-28-gdpr/
- Article 32 (Security): https://gdpr-info.eu/art-32-gdpr/
- Standard Contractual Clauses: https://commission.europa.eu/law/law-topic/data-protection/international-dimension-data-protection/standard-contractual-clauses-scc_en

### Irish Data Protection Commission
- Website: https://www.dataprotection.ie
- DPIA guidance: https://www.dataprotection.ie/en/organisations/know-your-obligations/data-protection-impact-assessments
- International transfers: https://www.dataprotection.ie/en/organisations/know-your-obligations/international-transfers

## Contact for Questions

If you need help with:
- DPA negotiation → Contact Anthropic sales: sales@anthropic.com
- GDPR compliance → Contact Irish DPC: info@dataprotection.ie
- Legal advice → Consult with a data protection lawyer familiar with Irish law

---

**Document Version:** 1.0
**Last Updated:** December 2025
**Next Review:** Before production deployment
