'use client';

// Auth is handled by our custom JWT session (src/lib/session.ts + /api/auth/*).
// next-auth is not used. This component is kept as a passthrough for future providers
// (e.g. analytics, theme) without modifying layout.tsx.
export function Providers({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
