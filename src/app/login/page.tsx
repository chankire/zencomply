'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { Shield, Lock, Mail, Eye, EyeOff, ArrowRight, User, Building2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { signIn } from 'next-auth/react';
import { demoLogin, registerUser, isAuthenticated, getDemoCredentials, accountExists, resetPassword } from '@/lib/demo-auth';

type Mode = 'login' | 'register' | 'reset';
type ResetStep = 'enter-email' | 'new-password' | 'success';

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>('login');

  // Login fields
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [loginError, setLoginError] = useState('');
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

  // Reset fields
  const [resetStep, setResetStep] = useState<ResetStep>('enter-email');
  const [resetEmail, setResetEmail] = useState('');
  const [resetNewPassword, setResetNewPassword] = useState('');
  const [resetConfirm, setResetConfirm] = useState('');
  const [showResetPassword, setShowResetPassword] = useState(false);
  const [resetError, setResetError] = useState('');
  const [isResetLoading, setIsResetLoading] = useState(false);

  const [isMsLoading, setIsMsLoading] = useState(false);
  const demoCredentials = getDemoCredentials();

  const handleMicrosoftSignIn = async () => {
    setIsMsLoading(true);
    await signIn('microsoft-entra-id', { callbackUrl: '/auth/microsoft-callback' });
    // page will redirect — no need to reset loading state
  };

  useEffect(() => {
    if (isAuthenticated()) {
      router.push('/');
    }
  }, [router]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setIsLoginLoading(true);
    await new Promise(resolve => setTimeout(resolve, 600));
    const result = demoLogin(loginEmail, loginPassword);
    if (result.success) {
      router.push('/');
    } else {
      setLoginError(result.error || 'Login failed');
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
    await new Promise(resolve => setTimeout(resolve, 600));

    const result = registerUser(regName, regOrg, regEmail, regPassword);
    if (result.success) {
      router.push('/');
    } else {
      setRegError(result.error || 'Registration failed');
    }
    setIsRegLoading(false);
  };

  const handleResetEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetError('');
    setIsResetLoading(true);
    await new Promise(r => setTimeout(r, 400));
    if (!accountExists(resetEmail)) {
      setResetError('No account found with that email, or this account uses Microsoft sign-in.');
    } else {
      setResetStep('new-password');
    }
    setIsResetLoading(false);
  };

  const handleResetPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetError('');
    if (resetNewPassword !== resetConfirm) {
      setResetError('Passwords do not match');
      return;
    }
    setIsResetLoading(true);
    await new Promise(r => setTimeout(r, 400));
    const result = resetPassword(resetEmail, resetNewPassword);
    if (result.success) {
      setResetStep('success');
    } else {
      setResetError(result.error || 'Reset failed');
    }
    setIsResetLoading(false);
  };

  const startReset = () => {
    setMode('reset');
    setResetStep('enter-email');
    setResetEmail(loginEmail); // pre-fill from login email if already typed
    setResetNewPassword('');
    setResetConfirm('');
    setResetError('');
  };

  const fillDemoCredentials = () => {
    setLoginEmail(demoCredentials.email);
    setLoginPassword(demoCredentials.password);
  };

  const switchMode = (next: Mode) => {
    setMode(next);
    setLoginError('');
    setRegError('');
    setResetError('');
    if (next !== 'reset') {
      setResetStep('enter-email');
    }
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
            {/* Microsoft SSO — primary CTA for enterprise users */}
            {process.env.NEXT_PUBLIC_MICROSOFT_SSO_ENABLED === 'true' && (
              <div className="mb-5">
                <button
                  onClick={handleMicrosoftSignIn}
                  disabled={isMsLoading}
                  className="w-full flex items-center justify-center gap-3 h-12 rounded-xl bg-white hover:bg-slate-50 text-slate-800 font-semibold text-sm shadow-md transition-all duration-200 disabled:opacity-60"
                >
                  {isMsLoading ? (
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}
                      className="w-5 h-5 border-2 border-slate-300 border-t-blue-600 rounded-full"
                    />
                  ) : (
                    <>
                      {/* Microsoft logo SVG */}
                      <svg width="20" height="20" viewBox="0 0 21 21" xmlns="http://www.w3.org/2000/svg">
                        <rect x="1" y="1" width="9" height="9" fill="#f25022"/>
                        <rect x="11" y="1" width="9" height="9" fill="#7fba00"/>
                        <rect x="1" y="11" width="9" height="9" fill="#00a4ef"/>
                        <rect x="11" y="11" width="9" height="9" fill="#ffb900"/>
                      </svg>
                      Sign in with Microsoft
                    </>
                  )}
                </button>
                <div className="flex items-center gap-3 mt-4 mb-2">
                  <div className="flex-1 h-px bg-slate-700/50" />
                  <span className="text-xs text-slate-500">or continue with email</span>
                  <div className="flex-1 h-px bg-slate-700/50" />
                </div>
              </div>
            )}

            {/* Mode tabs — hidden when in reset flow */}
            {mode !== 'reset' && (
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
            {mode === 'reset' && <div className="mb-6" />}

            {/* HSE badge */}
            <div className="flex items-center justify-center mb-5">
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-xs font-medium">
                <Shield className="w-3.5 h-3.5" />
                HSE Audit V3.5 Ready
              </div>
            </div>

            <AnimatePresence mode="wait">
              {mode === 'login' ? (
                <motion.form
                  key="login"
                  initial={{ opacity: 0, x: -16 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 16 }}
                  transition={{ duration: 0.2 }}
                  onSubmit={handleLogin}
                  className="space-y-4"
                  id="sign-in-form"
                  aria-label="Sign in form"
                >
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

                  <div className="pt-2 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={fillDemoCredentials}
                      className="text-xs text-slate-500 hover:text-slate-400 underline underline-offset-2"
                    >
                      Use demo credentials
                    </button>
                    <button
                      type="button"
                      onClick={startReset}
                      className="text-xs text-blue-400 hover:text-blue-300 underline underline-offset-2"
                    >
                      Forgot password?
                    </button>
                  </div>
                </motion.form>
              ) : mode === 'register' ? (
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
                          required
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
                      <>Create Account &amp; Start <ArrowRight className="w-4 h-4 ml-2" /></>
                    )}
                  </Button>

                  <p className="text-center text-xs text-slate-500 leading-relaxed pt-1">
                    No email verification needed — access is instant.<br />
                    Your data is AES-256 encrypted and stored in your browser only.
                  </p>
                </motion.form>
              ) : (
                /* ── Password Reset ── */
                <motion.div
                  key="reset"
                  initial={{ opacity: 0, x: 16 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -16 }}
                  transition={{ duration: 0.2 }}
                  className="space-y-4"
                >
                  {resetStep === 'enter-email' && (
                    <form onSubmit={handleResetEmailSubmit} className="space-y-4">
                      <div className="text-center mb-2">
                        <p className="text-white font-semibold">Reset your password</p>
                        <p className="text-slate-400 text-xs mt-1">Enter your account email to continue</p>
                      </div>
                      <div className="space-y-2">
                        <label htmlFor="reset-email" className="text-sm font-medium text-white">Email</label>
                        <div className="relative">
                          <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                          <Input
                            id="reset-email"
                            type="email"
                            inputMode="email"
                            autoComplete="email"
                            autoCapitalize="none"
                            placeholder="Enter your email"
                            value={resetEmail}
                            onChange={e => setResetEmail(e.target.value)}
                            disabled={isResetLoading}
                            className="pl-10 h-12 bg-slate-800/50 border-slate-600 text-white placeholder:text-slate-400 focus:border-blue-400 focus:ring-blue-400/20"
                            required
                          />
                        </div>
                      </div>
                      {resetError && (
                        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} role="alert"
                          className="p-3 rounded-lg bg-red-500/20 border border-red-500/40 text-red-200 text-sm">
                          {resetError}
                        </motion.div>
                      )}
                      <Button type="submit" disabled={isResetLoading}
                        className="w-full bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-white font-semibold h-12 shadow-lg shadow-blue-500/30">
                        {isResetLoading ? (
                          <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}
                            className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full" />
                        ) : <>Continue <ArrowRight className="w-4 h-4 ml-2" /></>}
                      </Button>
                      <div className="text-center">
                        <button type="button" onClick={() => switchMode('login')}
                          className="text-xs text-slate-500 hover:text-slate-400 underline underline-offset-2">
                          Back to sign in
                        </button>
                      </div>
                    </form>
                  )}

                  {resetStep === 'new-password' && (
                    <form onSubmit={handleResetPasswordSubmit} className="space-y-4">
                      <div className="text-center mb-2">
                        <p className="text-white font-semibold">Choose a new password</p>
                        <p className="text-slate-400 text-xs mt-1">{resetEmail}</p>
                      </div>
                      <div className="space-y-2">
                        <label htmlFor="reset-new-password" className="text-sm font-medium text-white">New Password</label>
                        <div className="relative">
                          <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                          <Input
                            id="reset-new-password"
                            type={showResetPassword ? 'text' : 'password'}
                            autoComplete="new-password"
                            autoCapitalize="none"
                            placeholder="Min. 8 characters"
                            value={resetNewPassword}
                            onChange={e => setResetNewPassword(e.target.value)}
                            disabled={isResetLoading}
                            className="pl-10 pr-12 h-12 bg-slate-800/50 border-slate-600 text-white placeholder:text-slate-400 focus:border-blue-400 focus:ring-blue-400/20"
                            required
                          />
                          <button type="button" onClick={() => setShowResetPassword(!showResetPassword)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 focus:outline-none rounded p-2 -m-2"
                            aria-label={showResetPassword ? 'Hide password' : 'Show password'}>
                            {showResetPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                          </button>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <label htmlFor="reset-confirm" className="text-sm font-medium text-white">Confirm Password</label>
                        <div className="relative">
                          <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                          <Input
                            id="reset-confirm"
                            type={showResetPassword ? 'text' : 'password'}
                            autoComplete="new-password"
                            autoCapitalize="none"
                            placeholder="Repeat new password"
                            value={resetConfirm}
                            onChange={e => setResetConfirm(e.target.value)}
                            disabled={isResetLoading}
                            className="pl-10 h-12 bg-slate-800/50 border-slate-600 text-white placeholder:text-slate-400 focus:border-blue-400 focus:ring-blue-400/20"
                            required
                          />
                        </div>
                      </div>
                      {resetError && (
                        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} role="alert"
                          className="p-3 rounded-lg bg-red-500/20 border border-red-500/40 text-red-200 text-sm">
                          {resetError}
                        </motion.div>
                      )}
                      <Button type="submit" disabled={isResetLoading}
                        className="w-full bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-white font-semibold h-12 shadow-lg shadow-blue-500/30">
                        {isResetLoading ? (
                          <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}
                            className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full" />
                        ) : <>Set New Password <ArrowRight className="w-4 h-4 ml-2" /></>}
                      </Button>
                    </form>
                  )}

                  {resetStep === 'success' && (
                    <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="text-center space-y-4 py-2">
                      <div className="mx-auto w-14 h-14 rounded-full bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center">
                        <Shield className="w-7 h-7 text-emerald-400" />
                      </div>
                      <div>
                        <p className="text-white font-semibold">Password updated</p>
                        <p className="text-slate-400 text-xs mt-1">You can now sign in with your new password.</p>
                      </div>
                      <Button onClick={() => switchMode('login')}
                        className="w-full bg-gradient-to-r from-sky-500 to-blue-600 text-white font-semibold h-12">
                        Sign In <ArrowRight className="w-4 h-4 ml-2" />
                      </Button>
                    </motion.div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Security badges */}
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
          </div>
        </motion.div>

        <div className="mt-6 text-center text-blue-200/40 text-xs">
          HSE Audit Tool V3.5 · 10 Sections · 5-Tier Scoring
        </div>
      </motion.div>
    </div>
  );
}
