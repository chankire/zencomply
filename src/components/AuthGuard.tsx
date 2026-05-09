'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { motion } from 'framer-motion';
import { Shield } from 'lucide-react';
import type { SessionUser } from '@/lib/session';

interface AuthGuardProps {
  children: React.ReactNode;
}

export function AuthGuard({ children }: AuthGuardProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [isChecking, setIsChecking] = useState(true);

  useEffect(() => {
    if (pathname === '/login') {
      setIsChecking(false);
      return;
    }

    fetch('/api/auth/session')
      .then(res => {
        if (res.status === 401) {
          router.push('/login');
        } else {
          setIsChecking(false);
        }
      })
      .catch(() => router.push('/login'));
  }, [pathname, router]);

  if (isChecking && pathname !== '/login') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900 flex items-center justify-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center"
        >
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ repeat: Infinity, duration: 1.5, ease: 'linear' }}
            className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-gradient-to-br from-sky-500 to-blue-600 mb-4"
          >
            <Shield className="w-6 h-6 text-white" />
          </motion.div>
          <p className="text-blue-200/70 text-sm">Verifying access...</p>
        </motion.div>
      </div>
    );
  }

  return <>{children}</>;
}

// Hook for components that need the current user (email, name, orgName, isDemo)
export function useAuth() {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/auth/session')
      .then(res => (res.ok ? res.json() : null))
      .then((data: { user: SessionUser } | null) => {
        setUser(data?.user ?? null);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  return { user, loading, isAuthenticated: !!user };
}
