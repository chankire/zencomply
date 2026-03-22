# Future Authentication Requirements
## Production Deployment Roadmap

**Current Status:** ⚠️ Single-User Demo (No Backend Authentication)
**Required for Production:** ✓ Multi-User Authentication & Authorization
**Timeline:** Before processing real personal data

---

## 1. CURRENT ARCHITECTURE (DEMO MODE)

### 1.1 What Works Now
- ✓ Client-side encryption (AES-256-GCM)
- ✓ Browser-based data storage (localStorage)
- ✓ Single-user access (localhost or per-browser session)
- ✓ Privacy consent tracking
- ✓ Audit logging

### 1.2 Current Limitations
- ❌ No user authentication
- ❌ No role-based access control (RBAC)
- ❌ No audit of WHO accessed data (only WHAT was accessed)
- ❌ No backend database (data not persistent across devices)
- ❌ No multi-user collaboration
- ❌ No organization-level data segregation

**Conclusion:** Current architecture suitable for:
- ✓ Demo and testing
- ✓ Single-user pilot
- ✓ Proof of concept
- ❌ **NOT for production with real personal data**

---

## 2. AUTHENTICATION REQUIREMENTS (PRODUCTION)

### 2.1 User Authentication

**Minimum Requirements:**

| Requirement | Implementation | Priority |
|-------------|----------------|----------|
| **Email/Password Login** | NextAuth.js or similar | 🔴 Critical |
| **Password Complexity** | Min 12 chars, uppercase, lowercase, number, symbol | 🔴 Critical |
| **Password Hashing** | bcrypt or Argon2 | 🔴 Critical |
| **Session Management** | JWT or server-side sessions | 🔴 Critical |
| **Login Attempt Limiting** | Max 5 attempts, 15-min lockout | 🟠 High |
| **Password Reset** | Secure email-based reset | 🟠 High |
| **Email Verification** | Verify email on signup | 🟠 High |
| **Two-Factor Authentication (2FA)** | TOTP (Google Authenticator, Authy) | 🟡 Recommended |
| **Single Sign-On (SSO)** | SAML/OAuth (Azure AD, Google Workspace) | 🟢 Optional |

**Recommended Stack:**
```typescript
// Option 1: NextAuth.js (simplest)
import NextAuth from "next-auth"
import CredentialsProvider from "next-auth/providers/credentials"
import AzureADProvider from "next-auth/providers/azure-ad"

// Option 2: Supabase Auth (includes database)
import { createClient } from '@supabase/supabase-js'

// Option 3: Auth0 (enterprise)
import { Auth0Provider } from "@auth0/nextjs-auth0"
```

### 2.2 Authorization & Role-Based Access Control (RBAC)

**User Roles:**

| Role | Permissions | Use Case |
|------|-------------|----------|
| **Admin** | - All permissions<br>- User management<br>- Audit log access<br>- Data subject rights (SAR, erasure)<br>- System settings | IT manager, DPO |
| **Compliance Manager** | - View all carers<br>- Upload documents<br>- Edit carer data<br>- Export reports<br>- View audit logs (own actions) | Compliance officers |
| **Viewer** | - View carers (assigned only)<br>- View compliance status<br>- No upload/edit<br>- No export | HR staff, managers |
| **Auditor** | - Read-only access<br>- Export reports<br>- View audit logs<br>- No edit permissions | External auditors, HIQA inspectors |

**Permission Matrix:**

| Action | Admin | Compliance Manager | Viewer | Auditor |
|--------|-------|-------------------|--------|---------|
| **Upload Documents** | ✓ | ✓ | ✗ | ✗ |
| **Edit Carer Data** | ✓ | ✓ | ✗ | ✗ |
| **Delete Documents** | ✓ | ✓ | ✗ | ✗ |
| **View All Carers** | ✓ | ✓ | Assigned only | ✓ |
| **Export Reports** | ✓ | ✓ | ✗ | ✓ |
| **Manage Users** | ✓ | ✗ | ✗ | ✗ |
| **View Audit Logs** | ✓ | Own actions | ✗ | ✓ |
| **Subject Access Request** | ✓ | ✗ | ✗ | ✗ |
| **Data Erasure** | ✓ | ✗ | ✗ | ✗ |
| **System Settings** | ✓ | ✗ | ✗ | ✗ |

**Implementation:**
```typescript
// Middleware for role check
export function requireRole(allowedRoles: Role[]) {
  return async (req, res, next) => {
    const session = await getSession(req)
    if (!session || !allowedRoles.includes(session.user.role)) {
      return res.status(403).json({ error: 'Forbidden' })
    }
    next()
  }
}

// Usage
app.post('/api/upload', requireRole(['admin', 'compliance_manager']), uploadHandler)
```

---

## 3. BACKEND DATABASE REQUIREMENTS

### 3.1 Why Backend Database is Required

**Current (localStorage):**
- Data stored per browser/device
- No backup or redundancy
- No multi-user access
- No data segregation between organizations
- Limited storage (5-10 MB)

**Production Needs:**
- Centralized data storage
- Multi-device access
- Backup and disaster recovery
- Audit trail with user attribution
- Unlimited storage
- Organization-level isolation

### 3.2 Database Options

| Option | Pros | Cons | Cost |
|--------|------|------|------|
| **Supabase (PostgreSQL)** | - Includes auth<br>- Real-time updates<br>- Row-level security<br>- Easy setup | - Vendor lock-in<br>- US-based (SCCs required) | Free → €25/mo |
| **PlanetScale (MySQL)** | - Serverless<br>- Branching<br>- Great DX | - MySQL (less features than Postgres) | Free → €29/mo |
| **MongoDB Atlas** | - Flexible schema<br>- Good for documents | - NoSQL (less ACID guarantees) | Free → €57/mo |
| **Self-Hosted PostgreSQL** | - Full control<br>- EU hosting available<br>- No vendor lock-in | - Requires DevOps<br>- Backup management | Server costs |

**Recommendation:** **Supabase** (easiest) or **Self-Hosted PostgreSQL** (GDPR-safest if EU-hosted)

### 3.3 Data Model (Backend)

**Users Table:**
```sql
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(50) NOT NULL CHECK (role IN ('admin', 'compliance_manager', 'viewer', 'auditor')),
  organization_id UUID NOT NULL REFERENCES organizations(id),
  created_at TIMESTAMP DEFAULT NOW(),
  last_login TIMESTAMP,
  is_active BOOLEAN DEFAULT true,
  two_factor_enabled BOOLEAN DEFAULT false
);
```

**Organizations Table:**
```sql
CREATE TABLE organizations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT NOW(),
  retention_period_years INT DEFAULT 7,
  data_residency VARCHAR(10) DEFAULT 'IE' -- Country code
);
```

**Documents Table:**
```sql
CREATE TABLE documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id),
  file_name VARCHAR(255) NOT NULL,
  file_type VARCHAR(10) NOT NULL,
  uploaded_at TIMESTAMP DEFAULT NOW(),
  uploaded_by UUID NOT NULL REFERENCES users(id),
  document_type VARCHAR(50) NOT NULL,
  person_name VARCHAR(255) NOT NULL,
  person_normalized VARCHAR(255) NOT NULL, -- For matching
  issue_date DATE,
  expiry_date DATE,
  certificate_number VARCHAR(255),
  issuing_organization VARCHAR(255),
  status VARCHAR(20) NOT NULL, -- compliant, expiring_soon, expired
  days_until_expiry INT,
  confidence DECIMAL(3,2),
  -- Encrypted fields
  encrypted_data TEXT, -- All sensitive data encrypted at rest
  encryption_key_id VARCHAR(255),
  CONSTRAINT fk_organization FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE
);
```

**Audit Logs Table:**
```sql
CREATE TABLE audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id),
  user_id UUID REFERENCES users(id), -- Nullable for system events
  timestamp TIMESTAMP DEFAULT NOW(),
  event_type VARCHAR(100) NOT NULL,
  description TEXT NOT NULL,
  data_subject VARCHAR(255), -- Person name if applicable
  ip_address INET,
  user_agent TEXT,
  details JSONB,
  CONSTRAINT fk_organization FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE
);
```

**Row-Level Security (RLS) - Supabase Example:**
```sql
-- Users can only see data from their organization
ALTER TABLE documents ENABLE ROW LEVEL SECURITY;

CREATE POLICY org_isolation ON documents
  FOR ALL
  USING (organization_id = auth.jwt() ->> 'organization_id');
```

---

## 4. MIGRATION PLAN (localStorage → Backend)

### 4.1 Phase 1: Backend Setup (Week 1)
- [ ] Choose database provider (Supabase / self-hosted)
- [ ] Set up database schema
- [ ] Implement authentication (NextAuth.js)
- [ ] Create user management UI
- [ ] Test auth flow

### 4.2 Phase 2: Data Migration (Week 2)
- [ ] Create API endpoints for data sync
- [ ] Build migration script (localStorage → database)
- [ ] Test migration with demo data
- [ ] Implement encryption at rest (database-level)
- [ ] Verify audit log integration

### 4.3 Phase 3: Authorization (Week 3)
- [ ] Implement RBAC middleware
- [ ] Update UI to respect permissions
- [ ] Test role-based access
- [ ] Add organization isolation
- [ ] Test multi-user scenarios

### 4.4 Phase 4: Testing & Deployment (Week 4)
- [ ] Security audit
- [ ] Penetration testing (if budget allows)
- [ ] Load testing
- [ ] Backup/restore testing
- [ ] User acceptance testing (UAT)
- [ ] Production deployment

---

## 5. SECURITY ENHANCEMENTS

### 5.1 Additional Security Measures for Production

| Measure | Description | Priority |
|---------|-------------|----------|
| **Rate Limiting** | Max 10 API requests per minute per user | 🔴 Critical |
| **CSRF Protection** | Anti-CSRF tokens for state-changing operations | 🔴 Critical |
| **Input Validation** | Sanitize all user inputs | 🔴 Critical |
| **SQL Injection Prevention** | Parameterized queries only | 🔴 Critical |
| **XSS Prevention** | Already implemented (CSP), maintain | 🟢 Done |
| **Clickjacking Prevention** | Already implemented (X-Frame-Options), maintain | 🟢 Done |
| **HTTPS Only** | Force HTTPS, HSTS header | 🔴 Critical |
| **Secrets Management** | Use environment variables, never commit secrets | 🔴 Critical |
| **Dependency Scanning** | Dependabot, Snyk, or npm audit | 🟠 High |
| **WAF (Web Application Firewall)** | Cloudflare, AWS WAF | 🟡 Recommended |
| **DDoS Protection** | Cloudflare, rate limiting | 🟡 Recommended |

### 5.2 Compliance Security Requirements

**For GDPR/DPC:**
- ✓ Encryption at rest (database-level)
- ✓ Encryption in transit (HTTPS/TLS)
- ✓ Access controls (authentication + RBAC)
- ✓ Audit logging (WHO + WHAT + WHEN)
- ✓ Breach detection (log monitoring)
- ✓ Incident response plan (documented)

**For HIQA:**
- ✓ Access controls for staff files
- ✓ Audit trail for inspections
- ✓ Secure document storage
- ✓ Backup and recovery

---

## 6. COST ESTIMATE (PRODUCTION)

### 6.1 Infrastructure Costs (Monthly)

| Service | Provider | Cost (EUR) |
|---------|----------|------------|
| **Database** | Supabase Pro | €25 |
| **Authentication** | Included in Supabase | €0 |
| **File Storage** (if storing PDFs) | Supabase Storage 100GB | €10 |
| **Hosting** | Vercel Pro | €20 |
| **Domain + SSL** | Cloudflare | €0 (free tier) |
| **Backup** | Database snapshots | €5 |
| **Monitoring** | Sentry | €26 (team plan) |
| **Total** | | **€86/month** |

**Alternative (Self-Hosted):**
- VPS (4GB RAM, 2 vCPU): €15-30/mo
- Managed PostgreSQL: €20-50/mo
- Total: €35-80/mo (requires DevOps skills)

### 6.2 Development Costs

| Task | Hours | Rate (EUR) | Cost |
|------|-------|------------|------|
| **Backend Setup** | 20h | €75 | €1,500 |
| **Authentication** | 16h | €75 | €1,200 |
| **Authorization (RBAC)** | 12h | €75 | €900 |
| **Data Migration** | 8h | €75 | €600 |
| **Testing & QA** | 12h | €75 | €900 |
| **Security Audit** | 8h | €100 | €800 |
| **Total** | 76h | | **€5,900** |

---

## 7. DEPLOYMENT CHECKLIST

### 7.1 Pre-Deployment

**Technical:**
- [ ] Database deployed and tested
- [ ] Authentication implemented and tested
- [ ] RBAC implemented and tested
- [ ] Data encrypted at rest
- [ ] HTTPS enforced (HSTS enabled)
- [ ] Rate limiting configured
- [ ] CSRF protection enabled
- [ ] Input validation on all endpoints
- [ ] Audit logging functional
- [ ] Backup strategy tested (restore verified)

**Security:**
- [ ] Penetration test completed (if budget allows)
- [ ] Dependency vulnerabilities resolved (npm audit)
- [ ] Secrets in environment variables (not in code)
- [ ] Security headers verified (CSP, X-Frame-Options, etc.)
- [ ] WAF configured (Cloudflare or similar)

**Compliance:**
- [ ] DPA with Anthropic executed
- [ ] Standard Contractual Clauses signed
- [ ] ROPA updated with new architecture
- [ ] DPIA updated with new risks
- [ ] Privacy notice updated (backend processing disclosed)
- [ ] Staff training completed (data protection)
- [ ] DPO approval obtained

**Operational:**
- [ ] Monitoring alerts configured (Sentry, uptime)
- [ ] Incident response plan documented
- [ ] Backup schedule automated (daily)
- [ ] User documentation created
- [ ] Support process defined

### 7.2 Go-Live Decision

**Sign-Off Required From:**
- [ ] Data Protection Officer
- [ ] IT Security Manager
- [ ] Compliance Manager
- [ ] Managing Director

**Go/No-Go Criteria:**
- [ ] All critical security measures implemented
- [ ] All GDPR compliance requirements met
- [ ] DPA with Anthropic executed
- [ ] Backup and recovery tested
- [ ] User training completed
- [ ] Support process ready

---

## 8. MAINTENANCE & ONGOING

### 8.1 Regular Tasks

**Daily:**
- Monitor system health (uptime, errors)
- Check failed login attempts

**Weekly:**
- Review audit logs for anomalies
- Check database backups

**Monthly:**
- Security updates (npm audit, dependency updates)
- User access review (remove inactive users)
- Performance review

**Quarterly:**
- Security assessment
- ROPA review (if architecture changed)
- Disaster recovery drill

**Annually:**
- Penetration testing
- DPIA review
- Compliance certification (if applicable)

---

## 9. CONTACT & SUPPORT

**For Implementation:**
- Technical Lead: [Name]
- DevOps/Infrastructure: [Name]
- Security Consultant: [Name or Vendor]

**For Compliance:**
- Data Protection Officer: [Name]
- Legal Counsel: [Name or Firm]

---

**Document Version:** 1.0
**Last Updated:** December 2025
**Next Review:** Upon production deployment decision

