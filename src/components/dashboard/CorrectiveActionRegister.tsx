'use client';

import { useState, useMemo } from 'react';
import { CorrectiveAction, CorrectiveActionStatus, HSETier } from '@/types';
import { getHSETierBadgeClass } from '@/lib/compliance-rules';
import { cn } from '@/lib/utils';
import { Search, Filter, AlertTriangle, Clock, CheckCircle2, ChevronRight } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

interface CorrectiveActionRegisterProps {
  actions: CorrectiveAction[];
  onStatusChange?: (id: string, status: CorrectiveActionStatus) => void;
}

const priorityConfig = {
  critical: { label: 'Critical', className: 'bg-red-100 text-red-800 border-red-300' },
  high: { label: 'High', className: 'bg-orange-100 text-orange-800 border-orange-300' },
  medium: { label: 'Medium', className: 'bg-yellow-100 text-yellow-800 border-yellow-300' },
  low: { label: 'Low', className: 'bg-slate-100 text-slate-700 border-slate-300' },
};

const statusConfig = {
  open: { label: 'Open', icon: AlertTriangle, className: 'text-red-600' },
  in_progress: { label: 'In Progress', icon: Clock, className: 'text-amber-600' },
  resolved: { label: 'Resolved', icon: CheckCircle2, className: 'text-green-600' },
};

type GroupBy = 'carer' | 'section' | 'none';
type FilterBy = 'all' | CorrectiveActionStatus;

export function CorrectiveActionRegister({ actions, onStatusChange }: CorrectiveActionRegisterProps) {
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState<FilterBy>('all');
  const [groupBy, setGroupBy] = useState<GroupBy>('carer');

  const filteredActions = useMemo(() => {
    return actions.filter(action => {
      if (search && !action.carerName.toLowerCase().includes(search.toLowerCase()) &&
          !action.gap.toLowerCase().includes(search.toLowerCase())) {
        return false;
      }
      if (filterStatus !== 'all' && action.status !== filterStatus) return false;
      return true;
    });
  }, [actions, search, filterStatus]);

  const sortedActions = useMemo(() => {
    const priorityOrder = { critical: 0, high: 1, medium: 2, low: 3 };
    return [...filteredActions].sort((a, b) => {
      const statusOrder = { open: 0, in_progress: 1, resolved: 2 };
      const sd = statusOrder[a.status] - statusOrder[b.status];
      if (sd !== 0) return sd;
      return priorityOrder[a.priority] - priorityOrder[b.priority];
    });
  }, [filteredActions]);

  // Group actions
  const grouped = useMemo(() => {
    if (groupBy === 'none') return new Map([['All Actions', sortedActions]]);
    const map = new Map<string, CorrectiveAction[]>();
    sortedActions.forEach(action => {
      const key = groupBy === 'carer' ? action.carerName : `${action.sectionNumber}. ${action.sectionName}`;
      const existing = map.get(key) || [];
      existing.push(action);
      map.set(key, existing);
    });
    return map;
  }, [sortedActions, groupBy]);

  const openCount = actions.filter(a => a.status === 'open').length;
  const inProgressCount = actions.filter(a => a.status === 'in_progress').length;
  const resolvedCount = actions.filter(a => a.status === 'resolved').length;

  return (
    <div className="space-y-4">
      {/* Summary badges */}
      <div className="flex gap-3 flex-wrap">
        <span className="px-3 py-1.5 rounded-full text-sm font-medium bg-red-50 text-red-700 border border-red-200">
          {openCount} Open
        </span>
        <span className="px-3 py-1.5 rounded-full text-sm font-medium bg-amber-50 text-amber-700 border border-amber-200">
          {inProgressCount} In Progress
        </span>
        <span className="px-3 py-1.5 rounded-full text-sm font-medium bg-green-50 text-green-700 border border-green-200">
          {resolvedCount} Resolved
        </span>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <Input
            placeholder="Search actions..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <div className="flex gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="gap-1.5">
                <Filter className="w-3.5 h-3.5" />
                {filterStatus === 'all' ? 'All Status' : statusConfig[filterStatus].label}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem onClick={() => setFilterStatus('all')}>All Status</DropdownMenuItem>
              <DropdownMenuItem onClick={() => setFilterStatus('open')}>Open</DropdownMenuItem>
              <DropdownMenuItem onClick={() => setFilterStatus('in_progress')}>In Progress</DropdownMenuItem>
              <DropdownMenuItem onClick={() => setFilterStatus('resolved')}>Resolved</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="gap-1.5">
                Group: {groupBy === 'none' ? 'None' : groupBy === 'carer' ? 'Carer' : 'Section'}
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
        <div className="text-center py-12">
          <CheckCircle2 className="w-12 h-12 text-green-300 mx-auto mb-3" />
          <p className="text-slate-500">No corrective actions found</p>
        </div>
      ) : (
        <div className="space-y-6">
          {Array.from(grouped.entries()).map(([groupName, groupActions]) => (
            <div key={groupName}>
              {groupBy !== 'none' && (
                <h4 className="text-sm font-semibold text-slate-700 mb-2 flex items-center gap-2">
                  {groupName}
                  <span className="text-xs font-normal text-slate-400">
                    ({groupActions.filter(a => a.status === 'open').length} open)
                  </span>
                </h4>
              )}
              <div className="space-y-2">
                {groupActions.map(action => (
                  <ActionRow key={action.id} action={action} onStatusChange={onStatusChange} />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function ActionRow({
  action,
  onStatusChange,
}: {
  action: CorrectiveAction;
  onStatusChange?: (id: string, status: CorrectiveActionStatus) => void;
}) {
  const StatusIcon = statusConfig[action.status].icon;
  const nextStatus: CorrectiveActionStatus | null =
    action.status === 'open' ? 'in_progress' :
    action.status === 'in_progress' ? 'resolved' :
    null;

  return (
    <div className={cn(
      'flex items-start gap-3 p-3 rounded-lg border',
      action.status === 'resolved' ? 'bg-slate-50 opacity-60' : 'bg-white'
    )}>
      <StatusIcon className={cn('w-4 h-4 mt-0.5 flex-shrink-0', statusConfig[action.status].className)} />

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs font-mono text-slate-400">{action.questionRef}</span>
          <span className={cn(
            'px-1.5 py-0.5 text-xs font-medium rounded border',
            priorityConfig[action.priority].className
          )}>
            {priorityConfig[action.priority].label}
          </span>
          <span className="text-xs text-slate-400">
            S{action.sectionNumber}: {action.sectionName}
          </span>
        </div>
        <p className="text-sm text-slate-700 mt-1">{action.gap}</p>
        <p className="text-xs text-slate-400 mt-1">{action.carerName}</p>
      </div>

      {nextStatus && onStatusChange && (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onStatusChange(action.id, nextStatus)}
          className="text-xs gap-1 flex-shrink-0"
        >
          {nextStatus === 'in_progress' ? 'Start' : 'Resolve'}
          <ChevronRight className="w-3 h-3" />
        </Button>
      )}
    </div>
  );
}
