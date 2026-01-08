'use client';

import { useEffect, useState, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { Header } from '@/components/Header';
import { ComplianceMetrics } from '@/components/dashboard/ComplianceMetrics';
import { CarerTable } from '@/components/dashboard/CarerTable';
import { ExportButton } from '@/components/export/ExportButton';
import { Button } from '@/components/ui/button';
import { GlassCard, GlassCardContent, GlassCardHeader, GlassCardTitle } from '@/components/ui/glass-card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Carer, ComplianceMetrics as Metrics, ActionItem } from '@/types';
import { getCarers } from '@/lib/storage';
import { calculateMetrics, generateActionItems } from '@/lib/compliance-rules';
import { Upload, AlertTriangle, RefreshCw, Sparkles, TrendingUp, Eye, Calendar, Users, Building2 } from 'lucide-react';
import { loadDemoData } from '@/lib/demo-data';
import { useAuth } from '@/components/AuthGuard';

export default function DashboardPage() {
  const router = useRouter();
  const { user } = useAuth();
  const [carers, setCarers] = useState<Carer[]>([]);
  const [metrics, setMetrics] = useState<Metrics | null>(null);
  const [actionItems, setActionItems] = useState<ActionItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<'all' | 'compliant' | 'expiring_soon' | 'expired' | 'missing'>('all');
  const [showAllActionItems, setShowAllActionItems] = useState(false);
  const carerTableRef = useRef<HTMLDivElement>(null);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const loadedCarers = await getCarers();
      setCarers(loadedCarers);
      setMetrics(calculateMetrics(loadedCarers));
      setActionItems(generateActionItems(loadedCarers));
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
        if (!cancelled) {
          setCarers(loadedCarers);
          setMetrics(calculateMetrics(loadedCarers));
          setActionItems(generateActionItems(loadedCarers));
        }
      } catch (error) {
        if (!cancelled) {
          console.error('Failed to load data:', error);
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    };

    fetchData();

    return () => {
      cancelled = true;
    };
  }, []);

  const handleLoadDemo = useCallback(async () => {
    setIsLoading(true);
    await loadDemoData();
    loadData();
  }, [loadData]);

  const handleFilterClick = useCallback((filter: 'all' | 'compliant' | 'expiring_soon' | 'expired') => {
    setStatusFilter(filter);
    // Scroll to carer table
    setTimeout(() => {
      carerTableRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 100);
  }, []);

  const urgentItems = actionItems.filter(i => i.priority === 'urgent');

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-white to-teal-50">
        <Header />
        <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex items-center justify-center py-20">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
            >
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
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="max-w-lg mx-auto text-center py-20"
          >
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", delay: 0.2 }}
              className="mx-auto w-20 h-20 rounded-full bg-gradient-to-br from-emerald-100 to-teal-100 flex items-center justify-center mb-6"
            >
              <Upload className="w-10 h-10 text-emerald-600" />
            </motion.div>
            <h2 className="text-3xl font-bold text-gray-900 mb-3">
              No Documents Yet
            </h2>
            <p className="text-lg text-gray-600 mb-8">
              Upload compliance documents or load demo data to see your compliance dashboard.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Button onClick={() => router.push('/')} size="lg" className="gap-2">
                <Upload className="w-4 h-4" />
                Upload Documents
              </Button>
              <Button variant="outline" onClick={handleLoadDemo} size="lg" className="gap-2">
                <Sparkles className="w-4 h-4" />
                Load Demo Data
              </Button>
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
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6 p-4 rounded-xl bg-gradient-to-r from-sky-500/10 via-blue-500/10 to-indigo-500/10 border border-sky-200/50"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-sky-500 to-blue-600 flex items-center justify-center shadow-lg shadow-blue-500/20">
                  <Building2 className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-gray-900">
                    Welcome back, {user.organization}
                  </h2>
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
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-10"
        >
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-100 text-emerald-700 text-xs font-medium mb-3">
              <TrendingUp className="w-3 h-3" />
              Live Dashboard
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 tracking-tight">
              Compliance Dashboard
            </h1>
            <p className="text-lg text-gray-600 mt-2">
              Real-time overview of carer compliance status
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              onClick={loadData}
              className="gap-2"
            >
              <RefreshCw className="w-4 h-4" />
              Refresh
            </Button>
            <ExportButton carers={carers} />
          </div>
        </motion.div>

        {/* Urgent alerts */}
        {urgentItems.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <Alert variant="destructive" className="mb-8 border-red-300 bg-red-50/80 backdrop-blur-sm shadow-lg">
              <AlertTriangle className="h-5 w-5" />
              <AlertTitle className="text-base font-bold">Urgent Action Required</AlertTitle>
              <AlertDescription>
                <ul className="mt-2 space-y-1.5">
                  {urgentItems.slice(0, 3).map((item, index) => (
                    <li key={index} className="text-sm leading-relaxed">
                      <strong className="font-semibold">{item.carerName}:</strong> {item.issue}
                    </li>
                  ))}
                  {urgentItems.length > 3 && (
                    <li
                      className="text-sm text-red-700 font-medium cursor-pointer hover:underline flex items-center gap-1"
                      onClick={() => setShowAllActionItems(true)}
                    >
                      <Eye className="w-3 h-3" />
                      + {urgentItems.length - 3} more items requiring attention (click to view)
                    </li>
                  )}
                </ul>
              </AlertDescription>
            </Alert>
          </motion.div>
        )}

        {/* Metrics */}
        {metrics && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="mb-10"
          >
            <ComplianceMetrics metrics={metrics} onFilterClick={handleFilterClick} />
          </motion.div>
        )}

        {/* Carers list */}
        <motion.div
          ref={carerTableRef}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <GlassCard>
            <GlassCardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <GlassCardTitle>Carer Compliance Status</GlassCardTitle>
                  {statusFilter !== 'all' && (
                    <p className="text-sm text-gray-500 mt-1">
                      Filtered by: <span className="font-medium">{statusFilter.replace('_', ' ')}</span>
                      {' · '}
                      <button
                        onClick={() => setStatusFilter('all')}
                        className="text-emerald-600 hover:underline"
                      >
                        Clear filter
                      </button>
                    </p>
                  )}
                </div>
                <span className="text-sm text-gray-500 font-medium px-3 py-1 rounded-full bg-gray-100">
                  {carers.length} carers
                </span>
              </div>
            </GlassCardHeader>
            <GlassCardContent>
              <CarerTable carers={carers} initialFilter={statusFilter} />
            </GlassCardContent>
          </GlassCard>
        </motion.div>

        {/* HIQA 2025-2026 Note */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <GlassCard className="mt-10 bg-gradient-to-br from-emerald-50/80 to-teal-50/80 border-emerald-200/50">
            <GlassCardContent className="p-6">
              <h3 className="font-bold text-emerald-800 mb-3 text-lg flex items-center gap-2">
                <TrendingUp className="w-5 h-5" />
                HIQA 2025-2026 Compliance Notes
              </h3>
              <ul className="text-sm text-emerald-700 space-y-2 leading-relaxed">
                <li>• Home Support Services regulation coming into force - ensure all carers have required training</li>
                <li>• Garda Vetting re-vetting required every 3 years per National Vetting Bureau Acts</li>
                <li>• Safeguarding training mandatory under Draft National Standards for Home Support Services</li>
                <li>• New notification timelines require faster reporting to HIQA</li>
              </ul>
            </GlassCardContent>
          </GlassCard>
        </motion.div>
      </main>

      {/* All Action Items Dialog */}
      <Dialog open={showAllActionItems} onOpenChange={setShowAllActionItems}>
        <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>All Action Items ({urgentItems.length} urgent)</DialogTitle>
            <DialogDescription>
              Items requiring immediate attention
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            {urgentItems.map((item, index) => (
              <div
                key={index}
                className={`p-4 rounded-lg border-2 ${
                  item.priority === 'urgent'
                    ? 'border-red-200 bg-red-50'
                    : 'border-amber-200 bg-amber-50'
                }`}
              >
                <div className="flex items-start gap-3">
                  <AlertTriangle className={`w-5 h-5 flex-shrink-0 mt-0.5 ${
                    item.priority === 'urgent' ? 'text-red-600' : 'text-amber-600'
                  }`} />
                  <div className="flex-1">
                    <h4 className="font-semibold text-gray-900 mb-1">
                      {item.carerName}
                    </h4>
                    <p className="text-sm text-gray-700 mb-2">
                      <strong>Issue:</strong> {item.issue}
                    </p>
                    <p className="text-sm text-gray-600 mb-2">
                      <strong>Action:</strong> {item.recommendedAction}
                    </p>
                    {item.dueDate && (
                      <p className="text-xs text-gray-500">
                        Due: {new Date(item.dueDate).toLocaleDateString()}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
