'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { GitMerge, CheckCircle2, X, Users, ChevronDown, Sparkles, Star } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DuplicateCluster } from '@/lib/name-matching';
import { cn } from '@/lib/utils';

interface MergeCarersModalProps {
  clusters: DuplicateCluster[];
  onMerge: (canonicalName: string, carerIds: string[]) => Promise<void>;
  onDismiss: (clusterId: string) => void;
  onClose: () => void;
}

function ConfidenceBadge({ confidence }: { confidence: number }) {
  const pct = Math.round(confidence * 100);
  const colour =
    pct >= 90 ? 'bg-emerald-100 text-emerald-700 border-emerald-200' :
    pct >= 75 ? 'bg-amber-100  text-amber-700  border-amber-200' :
                'bg-slate-100  text-slate-600   border-slate-200';
  return (
    <span className={cn('px-2 py-0.5 text-xs font-semibold rounded-full border', colour)}>
      {pct}% match
    </span>
  );
}

function ClusterCard({
  cluster,
  onMerge,
  onDismiss,
}: {
  cluster: DuplicateCluster;
  onMerge: (canonicalName: string, carerIds: string[]) => Promise<void>;
  onDismiss: (clusterId: string) => void;
}) {
  const [canonical, setCanonical] = useState(cluster.suggestedCanonical);
  const [customName, setCustomName] = useState('');
  const [useCustom, setUseCustom] = useState(false);
  const [loading, setLoading] = useState(false);
  const [expanded, setExpanded] = useState(true);

  const effectiveName = useCustom ? customName.trim() : canonical;
  const totalDocs = cluster.carers.reduce((s, c) => s + c.documents.length, 0);
  const sortedCarers = [...cluster.carers].sort((a, b) => b.documents.length - a.documents.length);

  async function handleMerge() {
    if (!effectiveName) return;
    setLoading(true);
    try {
      await onMerge(effectiveName, cluster.carers.map(c => c.id));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="border border-slate-200 rounded-xl overflow-hidden bg-white shadow-sm">
      {/* Header */}
      <button
        onClick={() => setExpanded(e => !e)}
        className="w-full flex items-center justify-between px-4 py-3 bg-slate-50 hover:bg-slate-100 transition-colors text-left"
      >
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-violet-100 flex items-center justify-center">
            <Users className="w-3.5 h-3.5 text-violet-600" />
          </div>
          <span className="text-sm font-semibold text-slate-800">
            {cluster.carers.length} records — likely the same person
          </span>
          <ConfidenceBadge confidence={cluster.confidence} />
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <span>{totalDocs} docs total</span>
          <ChevronDown className={cn('w-4 h-4 transition-transform', expanded ? 'rotate-180' : '')} />
        </div>
      </button>

      {/* Body */}
      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="p-4 space-y-4">
              {/* Carer variants list */}
              <div className="space-y-1.5">
                {sortedCarers.map((carer, i) => (
                  <div
                    key={carer.id}
                    className="flex items-center justify-between px-3 py-2 rounded-lg bg-slate-50 border border-slate-100"
                  >
                    <div className="flex items-center gap-2">
                      {i === 0 && (
                        <Star className="w-3 h-3 text-amber-500 flex-shrink-0" />
                      )}
                      <span className={cn(
                        'text-sm font-medium',
                        i === 0 ? 'text-slate-900' : 'text-slate-600'
                      )}>
                        {carer.name}
                      </span>
                      {i === 0 && (
                        <span className="text-xs text-amber-600 font-medium bg-amber-50 px-1.5 py-0.5 rounded">
                          most docs
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-slate-500">
                        {carer.documents.length} doc{carer.documents.length !== 1 ? 's' : ''}
                      </span>
                      {typeof carer.hsePercentage === 'number' && (
                        <span className="text-xs font-medium text-slate-600">
                          {Math.round(carer.hsePercentage)}%
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Canonical name selector */}
              <div className="space-y-2">
                <p className="text-xs font-medium text-slate-600 uppercase tracking-wide">
                  Merge all {totalDocs} documents under this name:
                </p>
                {!useCustom ? (
                  <div className="flex items-center gap-2">
                    <select
                      value={canonical}
                      onChange={e => setCanonical(e.target.value)}
                      className="flex-1 text-sm border border-slate-200 rounded-lg px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-violet-400 focus:border-transparent"
                    >
                      {sortedCarers.map(c => (
                        <option key={c.id} value={c.name}>{c.name}</option>
                      ))}
                    </select>
                    <button
                      onClick={() => { setUseCustom(true); setCustomName(canonical); }}
                      className="text-xs text-violet-600 hover:text-violet-700 underline underline-offset-2 whitespace-nowrap"
                    >
                      Type a different name
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={customName}
                      onChange={e => setCustomName(e.target.value)}
                      placeholder="Enter canonical name..."
                      className="flex-1 text-sm border border-violet-300 rounded-lg px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-violet-400"
                      autoFocus
                    />
                    <button
                      onClick={() => setUseCustom(false)}
                      className="text-xs text-slate-500 hover:text-slate-700 underline underline-offset-2 whitespace-nowrap"
                    >
                      Use list
                    </button>
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="flex items-center gap-3 pt-1">
                <Button
                  onClick={handleMerge}
                  disabled={loading || !effectiveName}
                  className="flex-1 h-9 bg-violet-600 hover:bg-violet-700 text-white text-sm font-semibold gap-2"
                >
                  {loading ? (
                    <span className="animate-spin">⟳</span>
                  ) : (
                    <GitMerge className="w-3.5 h-3.5" />
                  )}
                  {loading ? 'Merging…' : `Merge into one carer`}
                </Button>
                <Button
                  variant="ghost"
                  onClick={() => onDismiss(cluster.id)}
                  disabled={loading}
                  className="h-9 text-sm text-slate-500 hover:text-slate-700 gap-1.5"
                >
                  <X className="w-3.5 h-3.5" />
                  Different people
                </Button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function MergeCarersModal({
  clusters: initialClusters,
  onMerge,
  onDismiss,
  onClose,
}: MergeCarersModalProps) {
  const [clusters, setClusters] = useState(initialClusters);
  const [mergedCount, setMergedCount] = useState(0);
  const allDone = clusters.length === 0;

  async function handleMerge(clusterId: string, canonicalName: string, carerIds: string[]) {
    await onMerge(canonicalName, carerIds);
    setClusters(prev => prev.filter(c => c.id !== clusterId));
    setMergedCount(n => n + 1);
  }

  function handleDismiss(clusterId: string) {
    onDismiss(clusterId);
    setClusters(prev => prev.filter(c => c.id !== clusterId));
  }

  const totalInitial = initialClusters.length;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-16 pb-8 px-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 12 }}
        transition={{ type: 'spring', stiffness: 300, damping: 28 }}
        className="relative w-full max-w-xl bg-white rounded-2xl shadow-2xl overflow-hidden"
      >
        {/* Modal header */}
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-violet-100 flex items-center justify-center">
              <Sparkles className="w-4.5 h-4.5 text-violet-600" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Smart Name Merge</h2>
              <p className="text-xs text-slate-500">
                {allDone
                  ? `${mergedCount} group${mergedCount !== 1 ? 's' : ''} resolved`
                  : `${clusters.length} of ${totalInitial} group${totalInitial !== 1 ? 's' : ''} remaining`}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5">
          {allDone ? (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-center py-8"
            >
              <div className="w-14 h-14 rounded-full bg-emerald-100 flex items-center justify-center mx-auto mb-4">
                <CheckCircle2 className="w-7 h-7 text-emerald-600" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-1">All done!</h3>
              <p className="text-sm text-slate-500 mb-2">
                {mergedCount > 0
                  ? `${mergedCount} group${mergedCount !== 1 ? 's' : ''} merged. The system has learned these name variations — future uploads will be auto-grouped.`
                  : 'All groups reviewed.'}
              </p>
              {mergedCount > 0 && (
                <p className="text-xs text-emerald-600 font-medium bg-emerald-50 px-3 py-1.5 rounded-full inline-block">
                  ✓ Auto-grouping active for {mergedCount} carer{mergedCount !== 1 ? 's' : ''}
                </p>
              )}
              <Button onClick={onClose} className="mt-6 px-8">
                Done
              </Button>
            </motion.div>
          ) : (
            <div className="space-y-3">
              <p className="text-sm text-slate-600 mb-4">
                ZenComply detected {clusters.length} group{clusters.length !== 1 ? 's' : ''} of carer files
                that appear to be the same person. Confirm each merge — the system will remember
                these name variations for all future uploads.
              </p>
              <AnimatePresence>
                {clusters.map(cluster => (
                  <motion.div
                    key={cluster.id}
                    initial={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0, marginBottom: 0 }}
                    transition={{ duration: 0.25 }}
                  >
                    <ClusterCard
                      cluster={cluster}
                      onMerge={(name, ids) => handleMerge(cluster.id, name, ids)}
                      onDismiss={handleDismiss}
                    />
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}
