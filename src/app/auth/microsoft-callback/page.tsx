'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { Shield } from 'lucide-react';

/**
 * Microsoft SSO is deferred to post-sale (Azure AD / Entra ID integration).
 * This stub redirects to the login page — the route must exist because
 * the Microsoft OAuth redirect_uri is registered, but SSO is not yet active.
 */
export default function MicrosoftCallbackPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/login');
  }, [router]);

  return (
    <div className="min-h-[100dvh] bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900 flex items-center justify-center">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="text-center"
      >
        <div className="flex flex-col items-center gap-4">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ repeat: Infinity, duration: 1.5, ease: 'linear' }}
            className="inline-flex items-center justify-center w-14 h-14 rounded-xl bg-gradient-to-br from-sky-500 to-blue-600"
          >
            <Shield className="w-7 h-7 text-white" />
          </motion.div>
          <p className="text-blue-200/70 text-sm">Redirecting...</p>
        </div>
      </motion.div>
    </div>
  );
}
