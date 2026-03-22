'use client';

import { useState, useEffect } from 'react';
import { X, Shield, Lock, Database, FileText, UserCheck, AlertCircle } from 'lucide-react';
import { logAuditEvent } from '@/lib/audit-log';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

const PRIVACY_CONSENT_KEY = 'auditready_privacy_consent';
const PRIVACY_CONSENT_VERSION = '1.0';

/**
 * GDPR-compliant Privacy Notice for AuditReady
 * Implements GDPR Article 13 transparency requirements
 */
export function PrivacyNotice() {
  const [showBanner, setShowBanner] = useState(false);
  const [showFullNotice, setShowFullNotice] = useState(false);

  useEffect(() => {
    // Check if user has already consented
    const consent = localStorage.getItem(PRIVACY_CONSENT_KEY);
    if (!consent || consent !== PRIVACY_CONSENT_VERSION) {
      setShowBanner(true);
    }
  }, []);

  const handleAccept = async () => {
    localStorage.setItem(PRIVACY_CONSENT_KEY, PRIVACY_CONSENT_VERSION);
    setShowBanner(false);
    setShowFullNotice(false);

    // Log consent
    await logAuditEvent('PRIVACY_CONSENT_GIVEN', `User consented to privacy notice v${PRIVACY_CONSENT_VERSION}`);
  };

  const handleDecline = () => {
    // User declined - they cannot use the application
    alert(
      'ZenComplyAI requires your consent to process your data in order to function. ' +
      'Without this consent, we cannot provide the compliance checking service.'
    );
  };

  const handleViewFullNotice = () => {
    setShowFullNotice(true);
  };

  if (!showBanner && !showFullNotice) {
    return null;
  }

  return (
    <>
      {/* Privacy Consent Banner */}
      {showBanner && !showFullNotice && (
        <div className="fixed bottom-0 left-0 right-0 bg-slate-900 text-white p-4 shadow-lg z-50 border-t-4 border-blue-500">
          <div className="container mx-auto max-w-6xl">
            <div className="flex items-start gap-4">
              <Shield className="w-6 h-6 text-blue-400 flex-shrink-0 mt-1" />
              <div className="flex-1">
                <h3 className="font-semibold text-lg mb-2">Privacy Notice - Your Data Rights</h3>
                <p className="text-sm text-slate-300 mb-3">
                  ZenComplyAI processes sensitive healthcare compliance data on your device.
                  We use client-side encryption and third-party AI (Anthropic Claude) for document analysis.
                  Your data is stored locally in your browser and processed securely.
                </p>
                <div className="flex flex-wrap gap-3">
                  <Button
                    onClick={handleAccept}
                    className="bg-blue-600 hover:bg-blue-700"
                  >
                    Accept & Continue
                  </Button>
                  <Button
                    onClick={handleDecline}
                    variant="outline"
                    className="border-slate-600 hover:bg-slate-800"
                  >
                    Decline
                  </Button>
                  <Button
                    onClick={handleViewFullNotice}
                    variant="ghost"
                    className="text-blue-400 hover:text-blue-300 hover:bg-slate-800"
                  >
                    View Full Privacy Notice
                  </Button>
                </div>
              </div>
              <button
                onClick={() => setShowBanner(false)}
                className="text-slate-400 hover:text-white"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Full Privacy Notice Dialog */}
      <Dialog open={showFullNotice} onOpenChange={setShowFullNotice}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-2xl">
              <Shield className="w-6 h-6 text-blue-600" />
              Privacy Notice & Data Protection
            </DialogTitle>
            <DialogDescription>
              Information about how ZenComplyAI processes your data under GDPR and Irish Data Protection Act 2018
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6 text-sm">
            {/* Data Controller */}
            <section>
              <h3 className="font-semibold text-lg mb-2 flex items-center gap-2">
                <UserCheck className="w-5 h-5 text-blue-600" />
                Data Controller
              </h3>
              <p className="text-slate-700">
                This application is provided as a demonstration tool. If you deploy this for your organization,
                you become the Data Controller under GDPR Article 4(7) and are responsible for data processing activities.
              </p>
            </section>

            {/* Legal Basis */}
            <section>
              <h3 className="font-semibold text-lg mb-2 flex items-center gap-2">
                <FileText className="w-5 h-5 text-blue-600" />
                Legal Basis for Processing
              </h3>
              <div className="space-y-2 text-slate-700">
                <p>
                  <strong>Legal basis:</strong> Consent (GDPR Article 6(1)(a)) and Legitimate Interest (GDPR Article 6(1)(f))
                </p>
                <p>
                  <strong>Special category data:</strong> Healthcare compliance documents may contain special category data
                  (Garda Vetting disclosures). Processing is based on:
                </p>
                <ul className="list-disc ml-6 space-y-1">
                  <li>Explicit consent (GDPR Article 9(2)(a))</li>
                  <li>Compliance with legal obligations (HIQA regulations)</li>
                  <li>Employment, social security and social protection law (GDPR Article 9(2)(b))</li>
                </ul>
              </div>
            </section>

            {/* Data Collected */}
            <section>
              <h3 className="font-semibold text-lg mb-2 flex items-center gap-2">
                <Database className="w-5 h-5 text-blue-600" />
                Data We Process
              </h3>
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 mb-3">
                <div className="flex gap-2">
                  <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0" />
                  <p className="text-sm text-amber-800">
                    <strong>Special Category Data:</strong> Documents may include Garda Vetting disclosures (criminal records),
                    health data, or other sensitive information as defined by GDPR Article 9.
                  </p>
                </div>
              </div>
              <ul className="list-disc ml-6 space-y-1 text-slate-700">
                <li>Staff names from compliance certificates</li>
                <li>Certificate details (issue dates, expiry dates, certificate numbers)</li>
                <li>Document metadata (file names, upload dates)</li>
                <li>Compliance status calculations</li>
                <li>Document text content (sent to third-party processor for AI analysis)</li>
              </ul>
            </section>

            {/* Storage & Security */}
            <section>
              <h3 className="font-semibold text-lg mb-2 flex items-center gap-2">
                <Lock className="w-5 h-5 text-blue-600" />
                Storage & Security
              </h3>
              <div className="space-y-2 text-slate-700">
                <p><strong>Local Storage:</strong></p>
                <ul className="list-disc ml-6 space-y-1">
                  <li>Data is stored in your browser's localStorage (client-side only)</li>
                  <li>AES-256-GCM encryption applied before storage (encryption key in sessionStorage)</li>
                  <li>Encryption key is ephemeral - cleared when browser session ends</li>
                  <li>No server-side database or cloud storage</li>
                </ul>

                <p className="mt-3"><strong>Security Measures:</strong></p>
                <ul className="list-disc ml-6 space-y-1">
                  <li>Client-side encryption using Web Crypto API (FIPS 140-2 compliant)</li>
                  <li>Content Security Policy (CSP) to prevent XSS attacks</li>
                  <li>Secure HTTPS transmission</li>
                  <li>No cookies or tracking technologies</li>
                </ul>
              </div>
            </section>

            {/* Third-Party Processing */}
            <section>
              <h3 className="font-semibold text-lg mb-2 flex items-center gap-2">
                <Shield className="w-5 h-5 text-amber-600" />
                Third-Party Data Processing
              </h3>
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 space-y-2">
                <p className="text-slate-700">
                  <strong>Anthropic Claude AI</strong> (Data Processor under GDPR Article 28)
                </p>
                <ul className="list-disc ml-6 space-y-1 text-slate-700 text-sm">
                  <li>Document text is sent to Anthropic's API for AI-powered extraction</li>
                  <li>Anthropic processes data in accordance with their Data Processing Agreement (DPA)</li>
                  <li>Data minimization applied (max 4000 characters sent)</li>
                  <li>Anthropic's privacy policy: <a href="https://www.anthropic.com/privacy" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">anthropic.com/privacy</a></li>
                  <li>Anthropic retains API requests for 30 days for abuse prevention (then deleted)</li>
                </ul>
                <p className="text-sm text-slate-600 mt-2">
                  ⚠️ <strong>Important:</strong> If deploying for production use with real personal data,
                  you must execute a formal Data Processing Agreement with Anthropic.
                </p>
              </div>
            </section>

            {/* Data Retention */}
            <section>
              <h3 className="font-semibold text-lg mb-2">Data Retention</h3>
              <p className="text-slate-700">
                Data is retained in your browser until you explicitly clear it. Irish employment law
                recommends retaining staff records for 7 years after employment ends. You can delete
                data at any time using the "Clear All Data" function.
              </p>
            </section>

            {/* Your Rights */}
            <section>
              <h3 className="font-semibold text-lg mb-2">Your Data Rights (GDPR Articles 15-22)</h3>
              <div className="space-y-2 text-slate-700">
                <p>Under GDPR, you have the following rights:</p>
                <ul className="list-disc ml-6 space-y-1">
                  <li><strong>Right of Access (Art. 15):</strong> Export your data at any time</li>
                  <li><strong>Right to Rectification (Art. 16):</strong> Edit or update any stored information</li>
                  <li><strong>Right to Erasure (Art. 17):</strong> Delete all data using "Clear All Data"</li>
                  <li><strong>Right to Data Portability (Art. 20):</strong> Export data in JSON format</li>
                  <li><strong>Right to Object (Art. 21):</strong> Stop using the application at any time</li>
                  <li><strong>Right to Withdraw Consent (Art. 7(3)):</strong> Withdraw consent by clearing data</li>
                </ul>
              </div>
            </section>

            {/* Contact & Complaints */}
            <section>
              <h3 className="font-semibold text-lg mb-2">Contact & Complaints</h3>
              <div className="space-y-2 text-slate-700">
                <p>
                  For data protection concerns or to exercise your rights, contact your organization's
                  Data Protection Officer (if deployed for your organization).
                </p>
                <p>
                  <strong>Right to Lodge a Complaint:</strong> You can lodge a complaint with the Data Protection Commission (Ireland):
                </p>
                <ul className="list-none ml-6 text-sm">
                  <li>Email: info@dataprotection.ie</li>
                  <li>Phone: +353 57 868 4800</li>
                  <li>Website: <a href="https://www.dataprotection.ie" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">dataprotection.ie</a></li>
                </ul>
              </div>
            </section>

            {/* Updates */}
            <section className="border-t pt-4">
              <p className="text-xs text-slate-600">
                <strong>Privacy Notice Version:</strong> {PRIVACY_CONSENT_VERSION} |
                <strong> Last Updated:</strong> December 2025
              </p>
            </section>
          </div>

          {/* Action Buttons */}
          <div className="flex justify-end gap-3 pt-4 border-t">
            <Button
              onClick={handleDecline}
              variant="outline"
            >
              I Do Not Consent
            </Button>
            <Button
              onClick={handleAccept}
              className="bg-blue-600 hover:bg-blue-700"
            >
              I Understand & Consent
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

/**
 * Check if user has consented to privacy notice
 */
export function hasPrivacyConsent(): boolean {
  if (typeof window === 'undefined') return false;
  const consent = localStorage.getItem(PRIVACY_CONSENT_KEY);
  return consent === PRIVACY_CONSENT_VERSION;
}

/**
 * Clear privacy consent (for testing or user request to withdraw)
 */
export function clearPrivacyConsent(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(PRIVACY_CONSENT_KEY);
}
