'use client';

import { useState, useMemo, useCallback, useRef } from 'react';
import { CorrectiveAction, CorrectiveActionStatus } from '@/types';
import { cn } from '@/lib/utils';
import { Search, AlertTriangle, Clock, CheckCircle2, ChevronRight, Filter } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { motion, AnimatePresence } from 'framer-motion';

interface CorrectiveActionRegisterProps {
  actions: CorrectiveAction[];
  onStatusChange?: (id: string, status: CorrectiveActionStatus) => void;
}

const priorityConfig = {
  critical: { label: 'Critical', bg: 'bg-red-100', text: 'text-red-800', border: 'border-red-200', dot: 'bg-red-500' },
  high:     { label: 'High',     bg: 'bg-orange-100', text: 'text-orange-800', border: 'border-orange-200', dot: 'bg-orange-500' },
  medium:   { label: 'Medium',   bg: 'bg-amber-100', text: 'text-amber-800', border: 'border-amber-200', dot: 'bg-amber-400' },
  low:      { label: 'Low',      bg: 'bg-slate-100', text: 'text-slate-600', border: 'border-slate-200', dot: 'bg-slate-400' },
};

const statusConfig = {
  open:        { label: 'Open',        Icon: AlertTriangle, color: 'text-red-500',   bg: 'bg-red-50',   border: 'border-red-100' },
  in_progress: { label: 'In Progress', Icon: Clock,         color: 'text-amber-500', bg: 'bg-amber-50', border: 'border-amber-100' },
  resolved:    { label: 'Resolved',    Icon: CheckCircle2,  color: 'text-green-500', bg: 'bg-green-50', border: 'border-green-100' },
};

type GroupBy = 'carer' | 'section' | 'none';
type FilterBy = 'all' | CorrectiveActionStatus | 'critical' | 'high';

export function CorrectiveActionRegister({ actions, onStatusChange }: CorrectiveActionRegisterProps) {
  const [search, setSearch] = useState('');
  const [filterBy, setFilterBy] = useState<FilterBy>('all');
  const [groupBy, setGroupBy] = useState<GroupBy>('carer');
  const [toast, setToast] = useState<{ message: string; id: number } | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((message: string) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    const id = Date.now();
    setToast({ message, id });
    toastTimerRef.current = setTimeout(() => setToast(null), 3000);
  }, []);

  const handleStatusChange = useCallback((id: string, status: CorrectiveActionStatus) => {
    const label = statusConfig[status].label;
    showToast(`Action marked as ${label.toLowerCase()}`);
    onStatusChange?.(id, status);
  }, [onStatusChange, showToast]);

  const openCount       = useMemo(() => actions.filter(a => a.status === 'open').length, [actions]);
  const inProgressCount = useMemo(() => actions.filter(a => a.status === 'in_progress').length, [actions]);
  const resolvedCount   = useMemo(() => actions.filter(a => a.status === 'resolved').length, [actions]);
  const criticalCount   = useMemo(() => actions.filter(a => a.priority === 'critical' && a.status !== 'resolved').length, [actions]);

  const filteredActions = useMemo(() => {
    const q = search.toLowerCase();
    return actions.filter(action => {
      if (q && !action.carerName.toLowerCase().includes(q) && !action.gap.toLowerCase().includes(q) && !action.sectionName.toLowerCase().includes(q)) return false;
      if (filterBy === 'open')        return action.status === 'open';
      if (filterBy === 'in_progress') return action.status === 'in_progress';
      if (filterBy === 'resolved')    return action.status === 'resolved';
      if (filterBy === 'critical')    return action.priority === 'critical' && action.status !== 'resolved';
      if (filterBy === 'high')        return action.priority === 'high' && action.status !== 'resolved';
      return true;
    });
  }, [actions, search, filterBy]);

  const sortedActions = useMemo(() => {
    const po = { critical: 0, high: 1, medium: 2, low: 3 };
    const so = { open: 0, in_progress: 1, resolved: 2 };
    return [...filteredActions].sort((a, b) => so[a.status] - so[b.status] || po[a.priority] - po[b.priority]);
  }, [filteredActions]);

  const grouped = useMemo(() => {
    if (groupBy === 'none') return new Map([['All Actions', sortedActions]]);
    const map = new Map<string, CorrectiveAction[]>();
    sortedActions.forEach(action => {
      const key = groupBy === 'carer' ? action.carerName : `Section ${action.sectionNumber}: ${action.sectionName}`;
      map.set(key, [...(map.get(key) || []), action]);
    });
    return map;
  }, [sortedActions, groupBy]);

  const filterLabel: Record<FilterBy, string> = {
    all: 'All Actions', open: 'Open', in_progress: 'In Progress',
    resolved: 'Resolved', critical: 'Critical Only', high: 'High Priority',
  };

  return (
    <div className="space-y-5">
      {/* Summary stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Open', count: openCount, color: 'text-red-600', bg: 'bg-red-50', border: 'border-red-100' },
          { label: 'In Progress', count: inProgressCount, color: 'text-amber-600', bg: 'bg-amber-50', border: 'border-amber-100' },
          { label: 'Resolved', count: resolvedCount, color: 'text-green-600', bg: 'bg-green-50', border: 'border-green-100' },
          { label: 'Critical', count: criticalCount, color: 'text-red-700', bg: 'bg-red-50', border: 'border-red-200' },
        ].map(s => (
          <div key={s.label} className={cn('rounded-xl border p-4 text-center', s.bg, s.border)}>
            <p className={cn('text-2xl font-bold', s.color)}>{s.count}</p>
            <p className="text-xs text-gray-500 mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <Input
            placeholder="Search by carer, section, or gap description..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <div className="flex gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="gap-1.5 whitespace-nowrap">
                <Filter className="w-3.5 h-3.5" />
                {filterLabel[filterBy]}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              {(Object.keys(filterLabel) as FilterBy[]).map(k => (
                <DropdownMenuItem key={k} onClick={() => setFilterBy(k)}>
                  {filterLabel[k]}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="gap-1.5 whitespace-nowrap">
                Group: {groupBy === 'carer' ? 'By Carer' : groupBy === 'section' ? 'By Section' : 'None'}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem onClick={() => setGroupBy('carer')}>By Carer</DropdownMenuItem>
              <DropdownMenuItem onClick={() => setGroupBy('section')}>By Section</DropdownMenuItem>
              <DropdownMenuItem onClick={() => setGroupBy('none')}>No Grouping</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Actions list */}
      {sortedActions.length === 0 ? (
        <div className="text-center py-16 bg-slate-50 rounded-xl border border-slate-100">
          <CheckCircle2 className="w-12 h-12 text-green-400 mx-auto mb-3" />
          <p className="text-lg font-semibold text-slate-700">No actions found</p>
          <p className="text-sm text-slate-400 mt-1">
            {filterBy !== 'all' ? 'Try changing your filter' : 'All carers are fully compliant'}
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          <AnimatePresence>
            {Array.from(grouped.entries()).map(([groupName, groupActions]) => (
              <motion.div
                key={groupName}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
              >
                {groupBy !== 'none' && (
                  <div className="flex items-center gap-3 mb-3">
                    <h4 className="text-sm font-semibold text-slate-800">{groupName}</h4>
                    <div className="flex items-center gap-1.5">
                      {groupActions.filter(a => a.status === 'open').length > 0 && (
                        <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-700">
                          {groupActions.filter(a => a.status === 'open').length} open
                        </span>
                      )}
                      {groupActions.filter(a => a.status === 'in_progress').length > 0 && (
                        <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-700">
                          {groupActions.filter(a => a.status === 'in_progress').length} in progress
                        </span>
                      )}
                    </div>
                    <div className="flex-1 h-px bg-slate-100" />
                  </div>
                )}
                <div className="space-y-2">
                  {groupActions.map(action => (
                    <ActionRow key={action.id} action={action} onStatusChange={handleStatusChange} groupBy={groupBy} />
                  ))}
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}

      {/* Toast notification — confirms status changes to the user */}
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 16, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 px-4 py-3 bg-slate-900 text-white text-sm font-medium rounded-xl shadow-lg pointer-events-none"
            role="status"
            aria-live="polite"
          >
            <CheckCircle2 className="w-4 h-4 text-green-400 flex-shrink-0" />
            {toast.message}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function ActionRow({
  action,
  onStatusChange,
  groupBy,
}: {
  action: CorrectiveAction;
  onStatusChange?: (id: string, status: CorrectiveActionStatus) => void;
  groupBy: 'carer' | 'section' | 'none';
}) {
  const status = statusConfig[action.status];
  const priority = priorityConfig[action.priority];
  const StatusIcon = status.Icon;

  const nextStatus: CorrectiveActionStatus | null =
    action.status === 'open' ? 'in_progress' :
    action.status === 'in_progress' ? 'resolved' : null;

  const nextLabel = nextStatus === 'in_progress' ? 'Mark In Progress' : nextStatus === 'resolved' ? 'Mark Resolved' : null;

  return (
    <div className={cn(
      'flex items-start gap-4 p-4 rounded-xl border transition-all',
      action.status === 'resolved'
        ? 'bg-slate-50/50 border-slate-100 opacity-60'
        : cn(status.bg, status.border)
    )}>
      {/* Status icon */}
      <div className={cn('mt-0.5 flex-shrink-0')}>
        <StatusIcon className={cn('w-4 h-4', status.color)} />
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <div className="flex flex-wrap items-center gap-2 mb-1.5">
          {/* Priority badge */}
          <span className={cn(
            'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold border',
            priority.bg, priority.text, priority.border
          )}>
            <span className={cn('w-1.5 h-1.5 rounded-full', priority.dot)} />
            {priority.label}
          </span>

          {/* Section ref */}
          <span className="text-xs font-medium text-slate-500 bg-white border border-slate-200 px-2 py-0.5 rounded-full">
            S{action.sectionNumber}: {action.sectionName}
          </span>

          {/* Question ref — text-slate-600 for WCAG AA contrast (slate-400 fails at 2.7:1) */}
          <span className="text-xs font-mono text-slate-600 font-medium">{action.questionRef}</span>
        </div>

        {/* Gap description */}
        <p className="text-sm text-slate-800 font-medium leading-snug mb-1">
          {action.gap}
        </p>

        {/* Carer name (only when not grouped by carer) */}
        {groupBy !== 'carer' && (
          <p className="text-xs text-slate-500 mt-1 flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-slate-300 inline-block" />
            {action.carerName}
          </p>
        )}
      </div>

      {/* Status action button */}
      {nextStatus && nextLabel && onStatusChange && (
        <Button
          variant="outline"
          size="sm"
          onClick={() => onStatusChange(action.id, nextStatus)}
          className={cn(
            'flex-shrink-0 text-xs whitespace-nowrap gap-1',
            nextStatus === 'resolved'
              ? 'border-green-200 text-green-700 hover:bg-green-50'
              : 'border-amber-200 text-amber-700 hover:bg-amber-50'
          )}
        >
          {nextLabel}
          <ChevronRight className="w-3 h-3" />
        </Button>
      )}
    </div>
  );
}
