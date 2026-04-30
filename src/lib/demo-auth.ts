/**
 * Authentication System
 *
 * Supports two account types:
 * 1. Demo admin (admin@zencomplyai.com) — pre-loaded demo data, for internal use
 * 2. Self-registered users — clean slate, data namespaced to their email
 */

// Demo credentials — internal use only
const DEMO_CREDENTIALS = {
  email: 'admin@zencomplyai.com',
  password: 'ZenComply2025',
  user: {
    name: 'ZenComplyAI Admin',
    email: 'admin@zencomplyai.com',
    role: 'admin',
    organization: 'ZenComplyAI',
    isDemo: true,
  },
};

const AUTH_SESSION_KEY = 'zencomplyai_demo_session';
const USERS_STORAGE_KEY = 'zencomplyai_registered_users';

export interface DemoUser {
  name: string;
  email: string;
  role: string;
  organization: string;
  isDemo?: boolean;
}

export interface AuthSession {
  user: DemoUser;
  loginTime: string;
  expiresAt: string;
}

interface RegisteredUser {
  name: string;
  email: string;
  organization: string;
  passwordObf: string; // btoa-obfuscated password
  createdAt: string;
}

// ============================================================================
// Registered user storage (unencrypted — passwords are obfuscated, not sensitive
// data. Actual carer/document data is AES-256-GCM encrypted separately.)
// ============================================================================

function getRegisteredUsers(): RegisteredUser[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(USERS_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as RegisteredUser[]) : [];
  } catch {
    return [];
  }
}

function saveRegisteredUsers(users: RegisteredUser[]): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users));
}

function obfuscate(password: string, email: string): string {
  return btoa(password + '::' + email.toLowerCase());
}

// ============================================================================
// Registration
// ============================================================================

export interface RegisterResult {
  success: boolean;
  user?: DemoUser;
  error?: string;
}

export function registerUser(
  name: string,
  organization: string,
  email: string,
  password: string
): RegisterResult {
  const emailNorm = email.trim().toLowerCase();

  // Cannot use the reserved demo email
  if (emailNorm === DEMO_CREDENTIALS.email.toLowerCase()) {
    return { success: false, error: 'This email address is not available.' };
  }

  const existing = getRegisteredUsers();
  if (existing.some(u => u.email === emailNorm)) {
    return { success: false, error: 'An account with this email already exists.' };
  }

  const newUser: RegisteredUser = {
    name: name.trim(),
    email: emailNorm,
    organization: organization.trim(),
    passwordObf: obfuscate(password, emailNorm),
    createdAt: new Date().toISOString(),
  };

  saveRegisteredUsers([...existing, newUser]);

  const demoUser: DemoUser = {
    name: newUser.name,
    email: newUser.email,
    role: 'user',
    organization: newUser.organization,
    isDemo: false,
  };

  const session: AuthSession = {
    user: demoUser,
    loginTime: new Date().toISOString(),
    expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
  };

  if (typeof window !== 'undefined') {
    sessionStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(session));
  }

  return { success: true, user: demoUser };
}

// ============================================================================
// Login — checks demo credentials then registered users
// ============================================================================

export function demoLogin(
  email: string,
  password: string
): { success: boolean; user?: DemoUser; error?: string } {
  const emailNorm = email.trim().toLowerCase();

  // Check demo credentials first
  if (
    emailNorm === DEMO_CREDENTIALS.email.toLowerCase() &&
    password === DEMO_CREDENTIALS.password
  ) {
    const session: AuthSession = {
      user: DEMO_CREDENTIALS.user,
      loginTime: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
    };
    if (typeof window !== 'undefined') {
      sessionStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(session));
    }
    return { success: true, user: DEMO_CREDENTIALS.user };
  }

  // Check registered users
  const users = getRegisteredUsers();
  const match = users.find(
    u => u.email === emailNorm && u.passwordObf === obfuscate(password, emailNorm)
  );

  if (!match) {
    return { success: false, error: 'Invalid email or password' };
  }

  const demoUser: DemoUser = {
    name: match.name,
    email: match.email,
    role: 'user',
    organization: match.organization,
    isDemo: false,
  };

  const session: AuthSession = {
    user: demoUser,
    loginTime: new Date().toISOString(),
    expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
  };

  if (typeof window !== 'undefined') {
    sessionStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(session));
  }

  return { success: true, user: demoUser };
}

// ============================================================================
// Session helpers
// ============================================================================

export function isAuthenticated(): boolean {
  if (typeof window === 'undefined') return false;
  const sessionData = sessionStorage.getItem(AUTH_SESSION_KEY);
  if (!sessionData) return false;
  try {
    const session: AuthSession = JSON.parse(sessionData);
    return new Date() < new Date(session.expiresAt);
  } catch {
    return false;
  }
}

export function getCurrentUser(): DemoUser | null {
  if (typeof window === 'undefined') return null;
  const sessionData = sessionStorage.getItem(AUTH_SESSION_KEY);
  if (!sessionData) return null;
  try {
    const session: AuthSession = JSON.parse(sessionData);
    if (new Date() >= new Date(session.expiresAt)) {
      demoLogout();
      return null;
    }
    return session.user;
  } catch {
    return null;
  }
}

export function demoLogout(): void {
  if (typeof window !== 'undefined') {
    sessionStorage.removeItem(AUTH_SESSION_KEY);
  }
}

export function getDemoCredentials(): { email: string; password: string } {
  return { email: DEMO_CREDENTIALS.email, password: DEMO_CREDENTIALS.password };
}

/** Returns true only for the internal demo admin account */
export function isDemoUser(): boolean {
  const user = getCurrentUser();
  return user?.isDemo === true;
}

/**
 * Create a ZenComplyAI session from a verified Microsoft identity.
 * Called after NextAuth completes OAuth — no password needed (Microsoft vouched for them).
 */
export function loginWithMicrosoft(
  name: string,
  email: string,
  organization: string
): { success: boolean; user?: DemoUser; error?: string } {
  const emailNorm = email.trim().toLowerCase();

  // Do not allow the reserved demo admin email via Microsoft SSO
  if (emailNorm === DEMO_CREDENTIALS.email.toLowerCase()) {
    return { success: false, error: 'This email is reserved.' };
  }

  const demoUser: DemoUser = {
    name: name.trim() || emailNorm,
    email: emailNorm,
    role: 'user',
    organization: organization.trim() || 'Your Organisation',
    isDemo: false,
  };

  // Auto-register if first time (so their storage namespace exists)
  const existing = getRegisteredUsers();
  if (!existing.some(u => u.email === emailNorm)) {
    const newUser: RegisteredUser = {
      name: demoUser.name,
      email: emailNorm,
      organization: demoUser.organization,
      passwordObf: '', // no password — Microsoft handles auth
      createdAt: new Date().toISOString(),
    };
    saveRegisteredUsers([...existing, newUser]);
  }

  const session: AuthSession = {
    user: demoUser,
    loginTime: new Date().toISOString(),
    expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
  };

  if (typeof window !== 'undefined') {
    sessionStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(session));
  }

  return { success: true, user: demoUser };
}

/**
 * Check if an email has a resettable account.
 * Returns false for the demo admin (hardcoded) and Microsoft SSO accounts (no password).
 */
export function accountExists(email: string): boolean {
  const emailNorm = email.trim().toLowerCase();
  if (emailNorm === DEMO_CREDENTIALS.email.toLowerCase()) return false;
  const users = getRegisteredUsers();
  const user = users.find(u => u.email === emailNorm);
  return !!user && user.passwordObf !== '';
}

/**
 * Reset password for a registered user.
 * Not available for the demo admin account or Microsoft SSO accounts.
 */
export function resetPassword(
  email: string,
  newPassword: string
): { success: boolean; error?: string } {
  const emailNorm = email.trim().toLowerCase();

  if (emailNorm === DEMO_CREDENTIALS.email.toLowerCase()) {
    return { success: false, error: 'This account cannot be reset here. Contact ZenComplyAI support.' };
  }

  const users = getRegisteredUsers();
  const idx = users.findIndex(u => u.email === emailNorm);

  if (idx === -1) {
    return { success: false, error: 'No account found with that email address.' };
  }

  if (users[idx].passwordObf === '') {
    return { success: false, error: 'This account uses Microsoft sign-in. Please sign in with Microsoft instead.' };
  }

  if (newPassword.length < 8) {
    return { success: false, error: 'Password must be at least 8 characters.' };
  }

  users[idx].passwordObf = obfuscate(newPassword, emailNorm);
  saveRegisteredUsers(users);
  return { success: true };
}

/** Validates credentials without creating a session (used internally) */
export function validateCredentials(email: string, password: string): boolean {
  const emailNorm = email.trim().toLowerCase();
  if (
    emailNorm === DEMO_CREDENTIALS.email.toLowerCase() &&
    password === DEMO_CREDENTIALS.password
  ) {
    return true;
  }
  const users = getRegisteredUsers();
  return users.some(
    u => u.email === emailNorm && u.passwordObf === obfuscate(password, emailNorm)
  );
}
