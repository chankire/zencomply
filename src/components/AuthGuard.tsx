'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { motion } from 'framer-motion';
import { Shield } from 'lucide-react';
import { isAuthenticated, getCurrentUser, DemoUser } from '@/lib/demo-auth';

interface AuthGuardProps {
  children: React.ReactNode;
}

export function AuthGuard({ children }: AuthGuardProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [isChecking, setIsChecking] = useState(true);
  const [user, setUser] = useState<DemoUser | null>(null);

  useEffect(() => {
    // Skip auth check for login page
    if (pathname === '/login') {
      setIsChecking(false);
      return;
    }

    const checkAuth = () => {
      if (!isAuthenticated()) {
        router.push('/login');
      } else {
        setUser(getCurrentUser());
        setIsChecking(false);
      }
    };

    checkAuth();
  }, [pathname, router]);

  // Show loading state while checking auth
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
            transition={{ repeat: Infinity, duration: 1.5, ease: "linear" }}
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

// Export hook for components that need user info
export function useAuth() {
  const [user, setUser] = useState<DemoUser | null>(null);

  useEffect(() => {
    setUser(getCurrentUser());
  }, []);

  return { user, isAuthenticated: !!user };
}
