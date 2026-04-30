'use client';

import { useState, useEffect, useMemo } from 'react';
import { Search, Filter, ArrowUpDown, User } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { CarerCard } from './CarerCard';
import { CarerDetailDialog } from './CarerDetailDialog';
import { Carer, ComplianceStatus, HSETier } from '@/types';
import { cn } from '@/lib/utils';

interface CarerTableProps {
  carers: Carer[];
  initialFilter?: 'all' | ComplianceStatus;
  onDeleteCarer?: (carerId: string) => Promise<void>;
}

type SortOption = 'name' | 'tier' | 'documents' | 'percentage';
type FilterOption = 'all' | HSETier;

const TIER_ORDER: Record<HSETier, number> = { black: 0, purple: 1, orange: 2, yellow: 3, green: 4 };

export function CarerTable({ carers, initialFilter = 'all', onDeleteCarer }: CarerTableProps) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<FilterOption>('all');
  const [sort, setSort] = useState<SortOption>('tier');
  const [selectedCarer, setSelectedCarer] = useState<Carer | null>(null);

  const filteredCarers = useMemo(() => {
    return carers.filter((carer) => {
      if (search && !carer.name.toLowerCase().includes(search.toLowerCase())) return false;
      if (filter !== 'all' && carer.hseTier !== filter) return false;
      return true;
    });
  }, [carers, search, filter]);

  const sortedCarers = useMemo(() => {
    return [...filteredCarers].sort((a, b) => {
      switch (sort) {
        case 'name':
          return a.name.localeCompare(b.name);
        case 'documents':
          return b.documents.length - a.documents.length;
        case 'percentage':
          return a.hsePercentage - b.hsePercentage;
        case 'tier':
        default:
          return TIER_ORDER[a.hseTier] - TIER_ORDER[b.hseTier];
      }
    });
  }, [filteredCarers, sort]);

  const filterOptions: { value: FilterOption; label: string }[] = [
    { value: 'all', label: 'All Tiers' },
    { value: 'green', label: 'Fully Compliant' },
    { value: 'yellow', label: 'Substantially Compliant' },
    { value: 'orange', label: 'Partially Compliant' },
    { value: 'purple', label: 'Non-Compliant' },
    { value: 'black', label: 'Critically Non-Compliant' },
  ];

  const sortOptions: { value: SortOption; label: string }[] = [
    { value: 'tier', label: 'By HSE Tier' },
    { value: 'percentage', label: 'By Score' },
    { value: 'name', label: 'By Name' },
    { value: 'documents', label: 'By Documents' },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-400" />
          <Input
            placeholder="Search carers..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>

        <div className="flex gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="gap-2">
                <Filter className="w-4 h-4" />
                <span className="hidden sm:inline">
                  {filterOptions.find(o => o.value === filter)?.label}
                </span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {filterOptions.map((option) => (
                <DropdownMenuItem
                  key={option.value}
                  onClick={() => setFilter(option.value)}
                  className={cn(filter === option.value && 'bg-slate-100')}
                >
                  {option.label}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="gap-2">
                <ArrowUpDown className="w-4 h-4" />
                <span className="hidden sm:inline">Sort</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {sortOptions.map((option) => (
                <DropdownMenuItem
                  key={option.value}
                  onClick={() => setSort(option.value)}
                  className={cn(sort === option.value && 'bg-slate-100')}
                >
                  {option.label}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <div className="flex items-center justify-between text-sm text-slate-500">
        <span>Showing {sortedCarers.length} of {carers.length} carers</span>
      </div>

      {sortedCarers.length > 0 ? (
        <div className="space-y-3">
          {sortedCarers.map((carer) => (
            <CarerCard
              key={carer.id}
              carer={carer}
              onClick={() => setSelectedCarer(carer)}
            />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <User className="w-12 h-12 text-slate-300 mb-4" />
          <h3 className="text-lg font-medium text-slate-700 mb-1">No carers found</h3>
          <p className="text-sm text-slate-500">
            {search ? 'Try adjusting your search or filters' : 'Upload documents to get started'}
          </p>
        </div>
      )}

      {selectedCarer && (
        <CarerDetailDialog
          carer={selectedCarer}
          open={!!selectedCarer}
          onClose={() => setSelectedCarer(null)}
          onDelete={onDeleteCarer}
        />
      )}
    </div>
  );
}
