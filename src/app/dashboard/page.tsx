'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { Header } from '@/components/Header';
import { ComplianceMetrics } from '@/components/dashboard/ComplianceMetrics';
import { HSEOverview } from '@/components/dashboard/HSEOverview';
import { CarerTable } from '@/components/dashboard/CarerTable';
import { CorrectiveActionRegister } from '@/components/dashboard/CorrectiveActionRegister';
import { ExportButton } from '@/components/export/ExportButton';
import { Button } from '@/components/ui/button';
import { GlassCard, GlassCardContent, GlassCardHeader, GlassCardTitle } from '@/components/ui/glass-card';
import { Carer, ComplianceMetrics as Metrics, CorrectiveAction, CorrectiveActionStatus } from '@/types';
import { getCarers, getCorrectiveActions, updateCorrectiveAction, deleteCarer } from '@/lib/storage';
import { calculateMetrics } from '@/lib/compliance-rules';
import { Upload, RefreshCw, Sparkles, TrendingUp, Calendar, Users, Building2, BarChart3, ClipboardList, UserCheck, GitMerge } from 'lucide-react';
import { loadDemoData } from '@/lib/demo-data';
import { useAuth } from '@/components/AuthGuard';
import { isDemoUser } from '@/lib/demo-auth';
import { cn } from '@/lib/utils';
import { findDuplicateClusters, DuplicateCluster } from '@/lib/name-matching';
import { mergeCarers } from '@/lib/storage';
import { MergeCarersModal } from '@/components/dashboard/MergeCarersModal';
import { AnimatePresence } from 'framer-motion';

type Tab = 'overview' | 'carers' | 'actions';

export default function DashboardPage() {
  const router = useRouter();
  const { user } = useAuth();
  const [carers, setCarers] = useState<Carer[]>([]);
  const [metrics, setMetrics] = useState<Metrics | null>(null);
  const [correctiveActions, setCorrectiveActions] = useState<CorrectiveAction[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<Tab>('overview');
  const isDemo = isDemoUser();
  const [duplicateClusters, setDuplicateClusters] = useState<DuplicateCluster[]>([]);
  const [showMergeModal, setShowMergeModal] = useState(false);
  const [dismissedClusterIds, setDismissedClusterIds] = useState<Set<string>>(new Set());

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const loadedCarers = await getCarers();
      const loadedActions = await getCorrectiveActions();
      setCarers(loadedCarers);
      setMetrics(calculateMetrics(loadedCarers));
      setCorrectiveActions(loadedActions);
      // Detect duplicate carer cards on every reload
      setDuplicateClusters(findDuplicateClusters(loadedCarers));
    } catch (error) {
      console.error('Failed to load data:', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    const fetchData = async () => {
      setIsLoading(true);
      try {
        const loadedCarers = await getCarers();
        const loadedActions = await getCorrectiveActions();
        if (!cancelled) {
          setCarers(loadedCarers);
          setMetrics(calculateMetrics(loadedCarers));
          setCorrectiveActions(loadedActions);
          setDuplicateClusters(findDuplicateClusters(loadedCarers));
        }
      } catch (error) {
        if (!cancelled) console.error('Failed to load data:', error);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };
    fetchData();
    return () => { cancelled = true; };
  }, []);

  const handleLoadDemo = useCallback(async () => {
    setIsLoading(true);
    await loadDemoData();
    loadData();
  }, [loadData]);

  const handleDeleteCarer = useCallback(async (carerId: string) => {
    const newData = await deleteCarer(carerId);
    setCarers(newData.carers);
    setMetrics(calculateMetrics(newData.carers));
    setCorrectiveActions(newData.correctiveActions);
    setDuplicateClusters(findDuplicateClusters(newData.carers));
  }, []);

  const handleMerge = useCallback(async (canonicalName: string, carerIds: string[]) => {
    const newData = await mergeCarers(canonicalName, carerIds);
    setCarers(newData.carers);
    setMetrics(calculateMetrics(newData.carers));
    setCorrectiveActions(newData.correctiveActions);
    setDuplicateClusters(findDuplicateClusters(newData.carers));
  }, []);

  const handleDismissCluster = useCallback((clusterId: string) => {
    setDismissedClusterIds(prev => new Set([...prev, clusterId]));
  }, []);

  const handleActionStatusChange = useCallback(async (id: string, status: CorrectiveActionStatus) => {
    await updateCorrectiveAction(id, { status });
    setCorrectiveActions(prev =>
      prev.map(a => a.id === id ? { ...a, status, updatedAt: new Date().toISOString() } : a)
    );
  }, []);

  const tabs: { id: Tab; label: string; icon: typeof BarChart3; count?: number }[] = [
    { id: 'overview', label: 'Overview', icon: BarChart3 },
    { id: 'carers', label: 'Carers', icon: UserCheck, count: carers.length },
    { id: 'actions', label: 'Corrective Actions', icon: ClipboardList, count: correctiveActions.filter(a => a.status !== 'resolved').length },
  ];

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-white to-teal-50">
        <Header />
        <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex items-center justify-center py-20">
            <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1, ease: "linear" }}>
              <RefreshCw className="w-8 h-8 text-emerald-600" />
            </motion.div>
          </div>
        </main>
      </div>
    );
  }

  if (carers.length === 0) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-white to-teal-50">
        <Header />
        <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="max-w-lg mx-auto text-center py-20">
            <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", delay: 0.2 }}
              className="mx-auto w-20 h-20 rounded-full bg-gradient-to-br from-emerald-100 to-teal-100 flex items-center justify-center mb-6">
              <Upload className="w-10 h-10 text-emerald-600" />
            </motion.div>
            <h2 className="text-3xl font-bold text-gray-900 mb-3">No Documents Yet</h2>
            <p className="text-lg text-gray-600 mb-8">Upload carer documents or load demo data to see your HSE compliance dashboard.</p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Button onClick={() => router.push('/')} size="lg" className="gap-2">
                <Upload className="w-4 h-4" />
                Upload Documents
              </Button>
              {isDemo && (
                <Button variant="outline" onClick={handleLoadDemo} size="lg" className="gap-2">
                  <Sparkles className="w-4 h-4" />
                  Load Demo Data
                </Button>
              )}
            </div>
          </motion.div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-white to-teal-50">
      <Header />

      <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome Banner */}
        {user && (
          <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
            className="mb-6 p-4 rounded-xl bg-gradient-to-r from-sky-500/10 via-blue-500/10 to-indigo-500/10 border border-sky-200/50">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-sky-500 to-blue-600 flex items-center justify-center shadow-lg shadow-blue-500/20">
                  <Building2 className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-gray-900">Welcome back, {user.organization}</h2>
                  <p className="text-sm text-gray-600 flex items-center gap-2">
                    <Calendar className="w-3.5 h-3.5" />
                    {new Date().toLocaleDateString('en-IE', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                  </p>
                </div>
              </div>
              <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-white/80 rounded-full border border-sky-200/50 text-xs font-medium text-sky-700">
                <Users className="w-3.5 h-3.5" />
                {carers.length} Carers Tracked
              </div>
            </div>
          </motion.div>
        )}

        {/* Page header */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
          className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-100 text-emerald-700 text-xs font-medium mb-3">
              <TrendingUp className="w-3 h-3" />
              HSE Audit Tool V3.5
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 tracking-tight">Compliance Dashboard</h1>
          </div>

          <div className="flex items-center gap-3">
            {duplicateClusters.filter(c => !dismissedClusterIds.has(c.id)).length > 0 && (
              <Button
                onClick={() => setShowMergeModal(true)}
                className="gap-2 bg-violet-600 hover:bg-violet-700 text-white shadow-md shadow-violet-500/20"
              >
                <GitMerge className="w-4 h-4" />
                Smart Merge
                <span className="px-1.5 py-0.5 text-xs bg-white/20 rounded-full">
                  {duplicateClusters.filter(c => !dismissedClusterIds.has(c.id)).length}
                </span>
              </Button>
            )}
            <Button variant="outline" onClick={loadData} className="gap-2">
              <RefreshCw className="w-4 h-4" />
              Refresh
            </Button>
            <ExportButton carers={carers} />
          </div>
        </motion.div>

        {/* Smart Merge notification banner */}
        {duplicateClusters.filter(c => !dismissedClusterIds.has(c.id)).length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-4 flex items-center justify-between gap-4 px-4 py-3 rounded-xl bg-violet-50 border border-violet-200"
          >
            <div className="flex items-center gap-3">
              <GitMerge className="w-4 h-4 text-violet-600 flex-shrink-0" />
              <p className="text-sm text-violet-800">
                <span className="font-semibold">
                  {duplicateClusters.filter(c => !dismissedClusterIds.has(c.id)).length} possible duplicate
                  {duplicateClusters.filter(c => !dismissedClusterIds.has(c.id)).length !== 1 ? 's' : ''} detected.
                </span>{' '}
                ZenComply found carer files that may belong to the same person.
              </p>
            </div>
            <Button
              onClick={() => setShowMergeModal(true)}
              size="sm"
              className="flex-shrink-0 bg-violet-600 hover:bg-violet-700 text-white text-xs gap-1.5"
            >
              <GitMerge className="w-3.5 h-3.5" />
              Review now
            </Button>
          </motion.div>
        )}

        {/* Metrics */}
        {metrics && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="mb-6">
            <ComplianceMetrics metrics={metrics} />
          </motion.div>
        )}

        {/* Tabs */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="mb-6">
          <div className="flex gap-1 p-1 bg-slate-100 rounded-lg w-fit">
            {tabs.map(tab => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    'flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-colors',
                    activeTab === tab.id
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  )}
                >
                  <Icon className="w-4 h-4" />
                  <span className="hidden sm:inline">{tab.label}</span>
                  {tab.count !== undefined && tab.count > 0 && (
                    <span className={cn(
                      'px-1.5 py-0.5 text-xs rounded-full',
                      activeTab === tab.id ? 'bg-slate-100 text-slate-700' : 'bg-slate-200 text-slate-600'
                    )}>
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </motion.div>

        {/* Tab content */}
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
        >
          {activeTab === 'overview' && (
            <HSEOverview metrics={metrics!} carers={carers} />
          )}

          {activeTab === 'carers' && (
            <GlassCard>
              <GlassCardHeader>
                <div className="flex items-center justify-between">
                  <GlassCardTitle>Carer Compliance Status</GlassCardTitle>
                  <span className="text-sm text-gray-500 font-medium px-3 py-1 rounded-full bg-gray-100">
                    {carers.length} carers
                  </span>
                </div>
              </GlassCardHeader>
              <GlassCardContent>
                <CarerTable carers={carers} onDeleteCarer={handleDeleteCarer} />
              </GlassCardContent>
            </GlassCard>
          )}

          {activeTab === 'actions' && (
            <GlassCard>
              <GlassCardHeader>
                <GlassCardTitle>Corrective Action Register</GlassCardTitle>
              </GlassCardHeader>
              <GlassCardContent>
                <CorrectiveActionRegister
                  actions={correctiveActions}
                  onStatusChange={handleActionStatusChange}
                />
              </GlassCardContent>
            </GlassCard>
          )}
        </motion.div>

        {/* Smart Merge Modal */}
        <AnimatePresence>
          {showMergeModal && (
            <MergeCarersModal
              clusters={duplicateClusters.filter(c => !dismissedClusterIds.has(c.id))}
              onMerge={handleMerge}
              onDismiss={handleDismissCluster}
              onClose={() => setShowMergeModal(false)}
            />
          )}
        </AnimatePresence>

        {/* HSE Notes */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
          <GlassCard className="mt-10 bg-gradient-to-br from-emerald-50/80 to-teal-50/80 border-emerald-200/50">
            <GlassCardContent className="p-6">
              <h3 className="font-bold text-emerald-800 mb-3 text-lg flex items-center gap-2">
                <TrendingUp className="w-5 h-5" />
                HSE Audit Tool V3.5 — Compliance Notes
              </h3>
              <ul className="text-sm text-emerald-700 space-y-2 leading-relaxed">
                <li>- 7 scored sections mapped 1:1 to the HSE Audit Tool (Sections 6, 8 & 10 tracked at organisation level or outside document scope)</li>
                <li>- 5-tier scoring: Fully Compliant (green) to Critically Non-Compliant (black)</li>
                <li>- Garda Vetting re-vetting required every 3 years per National Vetting Bureau Acts</li>
                <li>- Conditional requirements: vehicle docs, dementia care, children first, police clearance for lived abroad</li>
                <li>- Corrective actions auto-generated from compliance gaps</li>
              </ul>
            </GlassCardContent>
          </GlassCard>
        </motion.div>
      </main>
    </div>
  );
}
