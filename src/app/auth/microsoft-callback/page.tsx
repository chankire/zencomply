'use client';

import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { Shield, CheckCircle2, AlertCircle } from 'lucide-react';
import { loginWithMicrosoft } from '@/lib/demo-auth';

/**
 * Bridge page: after Microsoft OAuth completes, this page reads the NextAuth
 * session and creates a ZenComplyAI local session (sessionStorage) so the
 * existing AuthGuard works without changes.
 */
export default function MicrosoftCallbackPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (status === 'loading') return;

    if (status === 'unauthenticated') {
      setError('Microsoft sign-in failed. Please try again.');
      setTimeout(() => router.push('/login'), 3000);
      return;
    }

    if (status === 'authenticated' && session?.user?.email) {
      const ext = session as typeof session & { organization?: string };
      const result = loginWithMicrosoft(
        session.user.name ?? session.user.email,
        session.user.email,
        ext.organization ?? 'Your Organisation'
      );

      if (result.success) {
        router.push('/');
      } else {
        setError('Could not create session. Please try again.');
        setTimeout(() => router.push('/login'), 3000);
      }
    }
  }, [status, session, router]);

  return (
    <div className="min-h-[100dvh] bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900 flex items-center justify-center">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="text-center"
      >
        {error ? (
          <div className="flex flex-col items-center gap-4">
            <AlertCircle className="w-12 h-12 text-red-400" />
            <p className="text-red-200 text-sm">{error}</p>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-4">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ repeat: Infinity, duration: 1.5, ease: 'linear' }}
              className="inline-flex items-center justify-center w-14 h-14 rounded-xl bg-gradient-to-br from-sky-500 to-blue-600"
            >
              <Shield className="w-7 h-7 text-white" />
            </motion.div>
            {status === 'authenticated' ? (
              <div className="flex items-center gap-2 text-emerald-300">
                <CheckCircle2 className="w-5 h-5" />
                <span className="text-sm font-medium">Verified — loading your dashboard...</span>
              </div>
            ) : (
              <p className="text-blue-200/70 text-sm">Completing Microsoft sign-in...</p>
            )}
          </div>
        )}
      </motion.div>
    </div>
  );
}
