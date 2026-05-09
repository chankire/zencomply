'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { Shield, Lock, Mail, Eye, EyeOff, ArrowRight, User, Building2, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

type Mode = 'login' | 'register' | 'email-sent';

function LoginPageInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [mode, setMode] = useState<Mode>('login');

  // Login fields
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [loginBanner, setLoginBanner] = useState('');
  const [isLoginLoading, setIsLoginLoading] = useState(false);

  // Register fields
  const [regName, setRegName] = useState('');
  const [regOrg, setRegOrg] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirm, setRegConfirm] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [regError, setRegError] = useState('');
  const [isRegLoading, setIsRegLoading] = useState(false);

  // Handle query params: ?verified=1 or ?error=xxx
  useEffect(() => {
    const verified = searchParams.get('verified');
    const error = searchParams.get('error');
    if (verified === '1') {
      setLoginBanner('✓ Email verified — you can now sign in.');
    } else if (error === 'token-expired') {
      setLoginError('Verification link has expired. Please register again.');
    } else if (error === 'invalid-token') {
      setLoginError('Invalid verification link. Please register again.');
    } else if (error === 'server-error') {
      setLoginError('Something went wrong. Please try again.');
    }
  }, [searchParams]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setLoginBanner('');
    setIsLoginLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });
      const data = await res.json() as { ok?: boolean; error?: string };
      if (res.ok && data.ok) {
        router.push('/');
      } else {
        setLoginError(data.error ?? 'Login failed');
      }
    } catch {
      setLoginError('Network error — please try again');
    }
    setIsLoginLoading(false);
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegError('');

    if (regPassword !== regConfirm) {
      setRegError('Passwords do not match');
      return;
    }
    if (regPassword.length < 8) {
      setRegError('Password must be at least 8 characters');
      return;
    }

    setIsRegLoading(true);
    try {
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: regName,
          email: regEmail,
          password: regPassword,
          orgName: regOrg,
        }),
      });
      const data = await res.json() as { ok?: boolean; error?: string };
      if (res.ok && data.ok) {
        setMode('email-sent');
      } else {
        setRegError(data.error ?? 'Registration failed');
      }
    } catch {
      setRegError('Network error — please try again');
    }
    setIsRegLoading(false);
  };

  const switchMode = (next: 'login' | 'register') => {
    setMode(next);
    setLoginError('');
    setLoginBanner('');
    setRegError('');
  };

  return (
    <div className="min-h-[100dvh] bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900 flex items-center justify-center p-4">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-blue-500/20 rounded-full blur-3xl" />
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-sky-500/20 rounded-full blur-3xl" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="relative w-full max-w-md px-4 sm:px-0"
      >
        {/* Logo */}
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
          className="text-center mb-6 sm:mb-8"
        >
          <div className="inline-flex items-center justify-center w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-gradient-to-br from-sky-500 to-blue-600 shadow-xl shadow-blue-500/40 mb-4">
            <span className="text-white font-bold text-2xl sm:text-3xl tracking-tight">ZC</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white mb-1 tracking-tight">ZenComplyAI</h1>
          <p className="text-blue-200/90 text-sm font-medium">HSE Compliance Platform</p>
        </motion.div>

        {/* Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.1 }}
          className="glass-card-dark"
        >
          <div className="p-6 sm:p-8">

            {/* Tab bar — hidden on email-sent screen */}
            {mode !== 'email-sent' && (
              <div className="flex rounded-xl bg-slate-800/60 p-1 mb-6">
                {(['login', 'register'] as const).map(m => (
                  <button
                    key={m}
                    onClick={() => switchMode(m)}
                    className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium transition-all duration-200 ${
                      mode === m
                        ? 'bg-gradient-to-r from-sky-500 to-blue-600 text-white shadow-md'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {m === 'login' ? 'Sign In' : 'Create Account'}
                  </button>
                ))}
              </div>
            )}

            {/* HSE badge */}
            {mode !== 'email-sent' && (
              <div className="flex items-center justify-center mb-5">
                <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-xs font-medium">
                  <Shield className="w-3.5 h-3.5" />
                  HSE Audit V3.5 Ready
                </div>
              </div>
            )}

            <AnimatePresence mode="wait">

              {/* ── Sign In ── */}
              {mode === 'login' && (
                <motion.form
                  key="login"
                  initial={{ opacity: 0, x: -16 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 16 }}
                  transition={{ duration: 0.2 }}
                  onSubmit={handleLogin}
                  className="space-y-4"
                  aria-label="Sign in form"
                >
                  {/* Success banner (post-verification) */}
                  {loginBanner && (
                    <motion.div
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="p-3 rounded-lg bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-sm flex items-center gap-2"
                    >
                      <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                      {loginBanner}
                    </motion.div>
                  )}

                  <div className="space-y-2">
                    <label htmlFor="login-email" className="text-sm font-medium text-white">Email</label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <Input
                        id="login-email"
                        type="email"
                        inputMode="email"
                        autoComplete="email"
                        autoCapitalize="none"
                        placeholder="Enter your email"
                        value={loginEmail}
                        onChange={e => setLoginEmail(e.target.value)}
                        disabled={isLoginLoading}
                        className="pl-10 h-12 bg-slate-800/50 border-slate-600 text-white placeholder:text-slate-400 focus:border-blue-400 focus:ring-blue-400/20"
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label htmlFor="login-password" className="text-sm font-medium text-white">Password</label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <Input
                        id="login-password"
                        type={showLoginPassword ? 'text' : 'password'}
                        autoComplete="current-password"
                        autoCapitalize="none"
                        placeholder="Enter your password"
                        value={loginPassword}
                        onChange={e => setLoginPassword(e.target.value)}
                        disabled={isLoginLoading}
                        className="pl-10 pr-12 h-12 bg-slate-800/50 border-slate-600 text-white placeholder:text-slate-400 focus:border-blue-400 focus:ring-blue-400/20"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowLoginPassword(!showLoginPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 focus:outline-none rounded p-2 -m-2"
                        aria-label={showLoginPassword ? 'Hide password' : 'Show password'}
                      >
                        {showLoginPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                      </button>
                    </div>
                  </div>

                  {loginError && (
                    <motion.div
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      role="alert"
                      className="p-3 rounded-lg bg-red-500/20 border border-red-500/40 text-red-200 text-sm"
                    >
                      {loginError}
                    </motion.div>
                  )}

                  <Button
                    type="submit"
                    disabled={isLoginLoading}
                    className="w-full bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-white font-semibold h-12 shadow-lg shadow-blue-500/30"
                  >
                    {isLoginLoading ? (
                      <motion.div
                        animate={{ rotate: 360 }}
                        transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}
                        className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full"
                      />
                    ) : (
                      <>Sign In <ArrowRight className="w-4 h-4 ml-2" /></>
                    )}
                  </Button>
                </motion.form>
              )}

              {/* ── Create Account ── */}
              {mode === 'register' && (
                <motion.form
                  key="register"
                  initial={{ opacity: 0, x: 16 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -16 }}
                  transition={{ duration: 0.2 }}
                  onSubmit={handleRegister}
                  className="space-y-4"
                  aria-label="Create account form"
                >
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2">
                      <label htmlFor="reg-name" className="text-sm font-medium text-white">Full Name</label>
                      <div className="relative">
                        <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                        <Input
                          id="reg-name"
                          type="text"
                          autoComplete="name"
                          placeholder="Your name"
                          value={regName}
                          onChange={e => setRegName(e.target.value)}
                          disabled={isRegLoading}
                          className="pl-10 h-11 bg-slate-800/50 border-slate-600 text-white placeholder:text-slate-400 focus:border-blue-400 focus:ring-blue-400/20 text-sm"
                          required
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <label htmlFor="reg-org" className="text-sm font-medium text-white">Organisation</label>
                      <div className="relative">
                        <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                        <Input
                          id="reg-org"
                          type="text"
                          autoComplete="organization"
                          placeholder="Company name"
                          value={regOrg}
                          onChange={e => setRegOrg(e.target.value)}
                          disabled={isRegLoading}
                          className="pl-10 h-11 bg-slate-800/50 border-slate-600 text-white placeholder:text-slate-400 focus:border-blue-400 focus:ring-blue-400/20 text-sm"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label htmlFor="reg-email" className="text-sm font-medium text-white">Work Email</label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <Input
                        id="reg-email"
                        type="email"
                        inputMode="email"
                        autoComplete="email"
                        autoCapitalize="none"
                        placeholder="you@yourcompany.com"
                        value={regEmail}
                        onChange={e => setRegEmail(e.target.value)}
                        disabled={isRegLoading}
                        className="pl-10 h-11 bg-slate-800/50 border-slate-600 text-white placeholder:text-slate-400 focus:border-blue-400 focus:ring-blue-400/20"
                        required
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2">
                      <label htmlFor="reg-password" className="text-sm font-medium text-white">Password</label>
                      <div className="relative">
                        <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                        <Input
                          id="reg-password"
                          type={showRegPassword ? 'text' : 'password'}
                          autoComplete="new-password"
                          autoCapitalize="none"
                          placeholder="Min. 8 chars"
                          value={regPassword}
                          onChange={e => setRegPassword(e.target.value)}
                          disabled={isRegLoading}
                          className="pl-10 pr-10 h-11 bg-slate-800/50 border-slate-600 text-white placeholder:text-slate-400 focus:border-blue-400 focus:ring-blue-400/20 text-sm"
                          required
                        />
                        <button
                          type="button"
                          onClick={() => setShowRegPassword(!showRegPassword)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 focus:outline-none rounded"
                          aria-label={showRegPassword ? 'Hide password' : 'Show password'}
                        >
                          {showRegPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <label htmlFor="reg-confirm" className="text-sm font-medium text-white">Confirm</label>
                      <div className="relative">
                        <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                        <Input
                          id="reg-confirm"
                          type={showRegPassword ? 'text' : 'password'}
                          autoComplete="new-password"
                          autoCapitalize="none"
                          placeholder="Repeat password"
                          value={regConfirm}
                          onChange={e => setRegConfirm(e.target.value)}
                          disabled={isRegLoading}
                          className="pl-10 h-11 bg-slate-800/50 border-slate-600 text-white placeholder:text-slate-400 focus:border-blue-400 focus:ring-blue-400/20 text-sm"
                          required
                        />
                      </div>
                    </div>
                  </div>

                  {regError && (
                    <motion.div
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      role="alert"
                      className="p-3 rounded-lg bg-red-500/20 border border-red-500/40 text-red-200 text-sm"
                    >
                      {regError}
                    </motion.div>
                  )}

                  <Button
                    type="submit"
                    disabled={isRegLoading}
                    className="w-full bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-white font-semibold h-12 shadow-lg shadow-blue-500/30"
                  >
                    {isRegLoading ? (
                      <motion.div
                        animate={{ rotate: 360 }}
                        transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}
                        className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full"
                      />
                    ) : (
                      <>Create Account <ArrowRight className="w-4 h-4 ml-2" /></>
                    )}
                  </Button>

                  <p className="text-center text-xs text-slate-500 leading-relaxed pt-1">
                    A verification email will be sent to your work address.<br />
                    Your data is encrypted end-to-end and GDPR compliant.
                  </p>
                </motion.form>
              )}

              {/* ── Email sent confirmation ── */}
              {mode === 'email-sent' && (
                <motion.div
                  key="email-sent"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="text-center space-y-5 py-4"
                >
                  <div className="mx-auto w-16 h-16 rounded-full bg-sky-500/20 border border-sky-400/40 flex items-center justify-center">
                    <Mail className="w-8 h-8 text-sky-400" />
                  </div>
                  <div>
                    <p className="text-white font-semibold text-lg">Check your inbox</p>
                    <p className="text-slate-400 text-sm mt-2 leading-relaxed">
                      We sent a verification link to<br />
                      <span className="text-sky-300 font-medium">{regEmail}</span>
                    </p>
                  </div>
                  <div className="p-4 rounded-xl bg-slate-800/60 text-left space-y-2">
                    <p className="text-slate-300 text-xs font-medium">Next steps:</p>
                    <ol className="text-slate-400 text-xs space-y-1 list-decimal list-inside">
                      <li>Open the email from ZenComplyAI</li>
                      <li>Click <span className="text-sky-300">Verify Email Address</span></li>
                      <li>Sign in with your new password</li>
                    </ol>
                  </div>
                  <p className="text-slate-500 text-xs">Link expires in 24 hours.</p>
                  <button
                    type="button"
                    onClick={() => switchMode('login')}
                    className="text-sm text-blue-400 hover:text-blue-300 underline underline-offset-2"
                  >
                    Back to sign in
                  </button>
                </motion.div>
              )}

            </AnimatePresence>

            {/* Security badges */}
            {mode !== 'email-sent' && (
              <div className="mt-6 pt-5 border-t border-slate-700/50">
                <div className="grid grid-cols-2 gap-3">
                  <div className="flex items-center gap-2 text-slate-300 text-xs">
                    <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-slate-700/50 flex items-center justify-center">
                      <Shield className="w-4 h-4 text-emerald-400" />
                    </div>
                    <span className="font-medium">AES-256 Encrypted</span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-300 text-xs">
                    <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-slate-700/50 flex items-center justify-center">
                      <Lock className="w-4 h-4 text-blue-400" />
                    </div>
                    <span className="font-medium">GDPR Compliant</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </motion.div>

        <div className="mt-6 text-center text-blue-200/40 text-xs">
          HSE Audit Tool V3.5 · 10 Sections · 5-Tier Scoring
        </div>
      </motion.div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginPageInner />
    </Suspense>
  );
}
