'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Upload, BarChart3, CheckCircle2, ArrowRight, X, FolderOpen, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { getCurrentUser } from '@/lib/demo-auth';

const ONBOARDED_KEY_PREFIX = 'zencomplyai_onboarded_';

function getOnboardedKey(): string {
  const user = getCurrentUser();
  if (!user) return ONBOARDED_KEY_PREFIX + 'guest';
  return ONBOARDED_KEY_PREFIX + user.email.replace(/[^a-z0-9]/gi, '_').toLowerCase();
}

export function useOnboarding() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    // Only show after mount (client-side) to avoid SSR mismatch
    const key = getOnboardedKey();
    if (!localStorage.getItem(key)) {
      setShow(true);
    }
  }, []);

  const dismiss = () => {
    const key = getOnboardedKey();
    localStorage.setItem(key, 'true');
    setShow(false);
  };

  return { show, dismiss };
}

interface OnboardingWizardProps {
  onDismiss: () => void;
}

const STEPS = [
  {
    icon: Sparkles,
    iconColor: 'text-sky-400',
    iconBg: 'bg-sky-500/20 border-sky-400/30',
    title: 'Welcome to ZenComplyAI',
    subtitle: 'HSE compliance in minutes, not hours',
    body: 'ZenComplyAI reads your carer documents, extracts the key information, and instantly scores compliance against the HSE Audit Tool V3.5 — all 7 scored sections, automatically.',
    cta: 'Show me how',
  },
  {
    icon: FolderOpen,
    iconColor: 'text-blue-400',
    iconBg: 'bg-blue-500/20 border-blue-400/30',
    title: 'Drop a folder, get a score',
    subtitle: 'Three steps — that\'s it',
    steps: [
      { icon: Upload, label: 'Drop a carer\'s folder', sub: 'PDFs, Word docs, images — all accepted' },
      { icon: Sparkles, label: 'ZenComply reads every document', sub: 'AI extracts names, dates, qualifications' },
      { icon: BarChart3, label: 'Instant HSE compliance score', sub: '5-tier rating with corrective actions' },
    ],
    cta: 'Got it',
  },
  {
    icon: CheckCircle2,
    iconColor: 'text-emerald-400',
    iconBg: 'bg-emerald-500/20 border-emerald-400/30',
    title: 'You\'re ready to go',
    subtitle: 'Start with one carer\'s folder',
    body: 'Drag and drop a carer\'s document folder into the upload area below. ZenComply will read everything and build their compliance profile automatically.',
    cta: 'Start uploading',
    isFinal: true,
  },
];

export function OnboardingWizard({ onDismiss }: OnboardingWizardProps) {
  const [step, setStep] = useState(0);
  const current = STEPS[step];
  const isLast = step === STEPS.length - 1;

  const advance = () => {
    if (isLast) {
      onDismiss();
    } else {
      setStep(s => s + 1);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 16 }}
        transition={{ type: 'spring', stiffness: 260, damping: 24 }}
        className="relative w-full max-w-md bg-white rounded-2xl shadow-2xl overflow-hidden"
      >
        {/* Skip button */}
        <button
          onClick={onDismiss}
          className="absolute top-4 right-4 z-10 p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
          aria-label="Skip intro"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Progress dots */}
        <div className="absolute top-4 left-1/2 -translate-x-1/2 flex gap-1.5 z-10">
          {STEPS.map((_, i) => (
            <div
              key={i}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                i === step ? 'w-6 bg-sky-500' : i < step ? 'w-1.5 bg-sky-300' : 'w-1.5 bg-slate-200'
              }`}
            />
          ))}
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -24 }}
            transition={{ duration: 0.22 }}
            className="p-8 pt-14"
          >
            {/* Icon */}
            <div className={`w-14 h-14 rounded-2xl border flex items-center justify-center mb-5 ${current.iconBg}`}>
              <current.icon className={`w-7 h-7 ${current.iconColor}`} />
            </div>

            {/* Title */}
            <h2 className="text-xl font-bold text-slate-900 mb-1">{current.title}</h2>
            <p className="text-sm text-slate-500 mb-5">{current.subtitle}</p>

            {/* Body */}
            {'body' in current && current.body && (
              <p className="text-sm text-slate-600 leading-relaxed mb-6">{current.body}</p>
            )}

            {/* Step list (step 2 only) */}
            {'steps' in current && current.steps && (
              <div className="space-y-3 mb-6">
                {current.steps.map((s, i) => (
                  <div key={i} className="flex items-start gap-3">
                    <div className="w-7 h-7 rounded-lg bg-blue-50 flex items-center justify-center flex-shrink-0 mt-0.5">
                      <s.icon className="w-3.5 h-3.5 text-blue-600" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-slate-800">{s.label}</p>
                      <p className="text-xs text-slate-500 mt-0.5">{s.sub}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* CTA */}
            <Button
              onClick={advance}
              className="w-full h-11 bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-white font-semibold shadow-lg shadow-blue-500/20"
            >
              {current.cta}
              {'isFinal' in current && current.isFinal
                ? <Upload className="w-4 h-4 ml-2" />
                : <ArrowRight className="w-4 h-4 ml-2" />
              }
            </Button>
          </motion.div>
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
