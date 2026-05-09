/**
 * Transactional email via Resend.
 * Set RESEND_API_KEY in .env.local (get one free at resend.com).
 * Set NEXT_PUBLIC_APP_URL to your deployment URL (or http://localhost:3000 for dev).
 */

import { Resend } from 'resend';

// Lazy initialisation — avoids throwing during Next.js static build phase
// when RESEND_API_KEY is not set in the build environment.
function getResend(): Resend {
  const key = process.env.RESEND_API_KEY;
  if (!key) throw new Error('RESEND_API_KEY is not configured');
  return new Resend(key);
}

const FROM = 'ZenComplyAI <noreply@zencomplyai.com>';

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000';

// ── Email verification ─────────────────────────────────────────────────────

export async function sendVerificationEmail(
  to: string,
  name: string,
  token: string,
): Promise<void> {
  const verifyUrl = `${APP_URL}/api/auth/verify-email?token=${token}`;

  const resend = getResend();
  const { error } = await resend.emails.send({
    from: FROM,
    to,
    subject: 'Verify your ZenComplyAI account',
    html: `
      <!DOCTYPE html>
      <html>
      <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background: #f8fafc; margin: 0; padding: 40px 16px;">
        <div style="max-width: 560px; margin: 0 auto; background: white; border-radius: 12px; overflow: hidden; box-shadow: 0 1px 3px rgba(0,0,0,0.1);">
          <!-- Header -->
          <div style="background: linear-gradient(135deg, #0ea5e9, #2563eb); padding: 32px; text-align: center;">
            <div style="display: inline-flex; align-items: center; justify-content: center; width: 56px; height: 56px; background: rgba(255,255,255,0.15); border-radius: 14px; margin-bottom: 12px;">
              <span style="color: white; font-weight: 700; font-size: 22px; letter-spacing: -0.5px;">ZC</span>
            </div>
            <h1 style="margin: 0; color: white; font-size: 22px; font-weight: 700;">ZenComplyAI</h1>
            <p style="margin: 4px 0 0; color: rgba(255,255,255,0.8); font-size: 13px;">HSE Compliance Platform</p>
          </div>

          <!-- Body -->
          <div style="padding: 32px;">
            <h2 style="margin: 0 0 8px; color: #0f172a; font-size: 20px;">Verify your email address</h2>
            <p style="color: #475569; margin: 0 0 24px; font-size: 15px;">Hi ${escapeHtml(name)},</p>
            <p style="color: #475569; margin: 0 0 28px; font-size: 15px; line-height: 1.6;">
              Thanks for signing up to ZenComplyAI. Click the button below to verify your email address and activate your account.
            </p>

            <div style="text-align: center; margin-bottom: 28px;">
              <a href="${verifyUrl}"
                 style="display: inline-block; background: linear-gradient(135deg, #0ea5e9, #2563eb); color: white; text-decoration: none;
                        font-weight: 600; font-size: 15px; padding: 14px 32px; border-radius: 10px;
                        box-shadow: 0 4px 12px rgba(37, 99, 235, 0.35);">
                Verify Email Address
              </a>
            </div>

            <p style="color: #94a3b8; font-size: 13px; margin: 0 0 8px; text-align: center;">
              This link expires in <strong>24 hours</strong>.
            </p>
            <p style="color: #94a3b8; font-size: 12px; margin: 0; text-align: center; word-break: break-all;">
              Or copy: <a href="${verifyUrl}" style="color: #0ea5e9;">${verifyUrl}</a>
            </p>
          </div>

          <!-- Footer -->
          <div style="border-top: 1px solid #e2e8f0; padding: 20px 32px; text-align: center;">
            <p style="color: #94a3b8; font-size: 12px; margin: 0;">
              If you didn't create an account with ZenComplyAI, you can safely ignore this email.
            </p>
            <p style="color: #cbd5e1; font-size: 11px; margin: 8px 0 0;">
              © ${new Date().getFullYear()} Zenchise Limited · HSE Audit Tool V3.5
            </p>
          </div>
        </div>
      </body>
      </html>
    `,
  });

  if (error) {
    throw new Error(`Failed to send verification email: ${error.message}`);
  }
}
