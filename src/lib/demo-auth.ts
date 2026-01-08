/**
 * Demo Authentication System
 *
 * Simple authentication for demo purposes.
 * In production, this would be replaced with a proper auth system (NextAuth, Clerk, etc.)
 */

// Demo credentials - in production these would be in a secure database
const DEMO_CREDENTIALS = {
  email: 'demo@rightathome.ie',
  password: 'RightAtHome2025',
  user: {
    name: 'Right at Home Admin',
    email: 'demo@rightathome.ie',
    role: 'admin',
    organization: 'Right at Home Ireland',
  },
};

const AUTH_SESSION_KEY = 'rightathome_demo_session';

export interface DemoUser {
  name: string;
  email: string;
  role: string;
  organization: string;
}

export interface AuthSession {
  user: DemoUser;
  loginTime: string;
  expiresAt: string;
}

/**
 * Validate demo credentials
 */
export function validateCredentials(email: string, password: string): boolean {
  return (
    email.toLowerCase() === DEMO_CREDENTIALS.email.toLowerCase() &&
    password === DEMO_CREDENTIALS.password
  );
}

/**
 * Login with demo credentials
 */
export function demoLogin(email: string, password: string): { success: boolean; user?: DemoUser; error?: string } {
  if (!validateCredentials(email, password)) {
    return { success: false, error: 'Invalid email or password' };
  }

  const session: AuthSession = {
    user: DEMO_CREDENTIALS.user,
    loginTime: new Date().toISOString(),
    expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(), // 24 hours
  };

  if (typeof window !== 'undefined') {
    sessionStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(session));
  }

  return { success: true, user: DEMO_CREDENTIALS.user };
}

/**
 * Check if user is logged in
 */
export function isAuthenticated(): boolean {
  if (typeof window === 'undefined') return false;

  const sessionData = sessionStorage.getItem(AUTH_SESSION_KEY);
  if (!sessionData) return false;

  try {
    const session: AuthSession = JSON.parse(sessionData);
    const now = new Date();
    const expiresAt = new Date(session.expiresAt);

    return now < expiresAt;
  } catch {
    return false;
  }
}

/**
 * Get current user
 */
export function getCurrentUser(): DemoUser | null {
  if (typeof window === 'undefined') return null;

  const sessionData = sessionStorage.getItem(AUTH_SESSION_KEY);
  if (!sessionData) return null;

  try {
    const session: AuthSession = JSON.parse(sessionData);
    const now = new Date();
    const expiresAt = new Date(session.expiresAt);

    if (now >= expiresAt) {
      demoLogout();
      return null;
    }

    return session.user;
  } catch {
    return null;
  }
}

/**
 * Logout
 */
export function demoLogout(): void {
  if (typeof window !== 'undefined') {
    sessionStorage.removeItem(AUTH_SESSION_KEY);
  }
}

/**
 * Get demo credentials for display
 */
export function getDemoCredentials(): { email: string; password: string } {
  return {
    email: DEMO_CREDENTIALS.email,
    password: DEMO_CREDENTIALS.password,
  };
}
