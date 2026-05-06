'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { User, ChevronDown, X, CheckCircle2, Search } from 'lucide-react';

export interface StaffMember {
  id: string;
  name: string;
}

interface CarerComboboxProps {
  staffList: StaffMember[];
  value: string;
  onChange: (name: string) => void;
  disabled?: boolean;
}

/**
 * Searchable combobox for selecting a carer from the org's canonical staff list.
 *
 * Search logic:
 * - Matches anywhere in the full name string (including parenthetical nicknames)
 * - Splits query on spaces so "Larry G" matches "Laurentiu (Larry) Graur"
 * - Case-insensitive
 */
function matchesCarer(member: StaffMember, query: string): boolean {
  if (!query.trim()) return true;
  const haystack = member.name.toLowerCase();
  const tokens = query.trim().toLowerCase().split(/\s+/);
  return tokens.every(token => haystack.includes(token));
}

export function CarerCombobox({ staffList, value, onChange, disabled }: CarerComboboxProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [highlighted, setHighlighted] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const filtered = staffList.filter(m => matchesCarer(m, query));
  const selected = staffList.find(m => m.name === value) ?? null;

  // Close on outside click
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  // Reset highlight when list changes
  useEffect(() => {
    setHighlighted(0);
  }, [query]);

  // Scroll highlighted item into view
  useEffect(() => {
    if (!listRef.current) return;
    const items = listRef.current.querySelectorAll('li[data-index]');
    const el = items[highlighted] as HTMLElement | undefined;
    el?.scrollIntoView({ block: 'nearest' });
  }, [highlighted]);

  const handleSelect = useCallback((member: StaffMember) => {
    onChange(member.name);
    setQuery('');
    setIsOpen(false);
  }, [onChange]);

  const handleClear = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    onChange('');
    setQuery('');
    inputRef.current?.focus();
  }, [onChange]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setQuery(e.target.value);
    if (!isOpen) setIsOpen(true);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen) {
      if (e.key === 'ArrowDown' || e.key === 'Enter') {
        setIsOpen(true);
        return;
      }
    }
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setHighlighted(h => Math.min(h + 1, filtered.length - 1));
        break;
      case 'ArrowUp':
        e.preventDefault();
        setHighlighted(h => Math.max(h - 1, 0));
        break;
      case 'Enter':
        e.preventDefault();
        if (filtered[highlighted]) handleSelect(filtered[highlighted]);
        break;
      case 'Escape':
        setIsOpen(false);
        setQuery('');
        break;
    }
  };

  const handleTriggerClick = () => {
    if (disabled) return;
    setIsOpen(prev => !prev);
    setTimeout(() => inputRef.current?.focus(), 50);
  };

  return (
    <div ref={containerRef} className="relative">
      {/* Trigger / selected display */}
      <div
        onClick={handleTriggerClick}
        className={`
          flex items-center gap-2 w-full px-3 py-3 rounded-lg border bg-white
          text-sm cursor-pointer transition-all shadow-sm
          ${disabled ? 'opacity-50 cursor-not-allowed' : 'hover:border-slate-400'}
          ${isOpen ? 'border-blue-500 ring-2 ring-blue-500/20' : 'border-slate-300'}
          ${selected ? 'text-slate-900' : 'text-slate-400'}
        `}
      >
        <User className="w-4 h-4 text-slate-400 flex-shrink-0" />
        {selected ? (
          <>
            <span className="flex-1 font-medium text-slate-900">{selected.name}</span>
            <span className="text-xs text-slate-400 mr-1">#{selected.id}</span>
          </>
        ) : (
          <span className="flex-1">Search for carer by name...</span>
        )}
        {selected ? (
          <button
            onClick={handleClear}
            className="text-slate-400 hover:text-slate-600 flex-shrink-0"
            title="Clear selection"
            type="button"
          >
            <X className="w-4 h-4" />
          </button>
        ) : (
          <ChevronDown className={`w-4 h-4 text-slate-400 flex-shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
        )}
      </div>

      {/* Dropdown */}
      {isOpen && !disabled && (
        <div className="absolute z-50 mt-1 w-full bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden">
          {/* Search input */}
          <div className="flex items-center gap-2 px-3 py-2.5 border-b border-slate-100">
            <Search className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={handleInputChange}
              onKeyDown={handleKeyDown}
              placeholder="Type a name or nickname..."
              className="flex-1 text-sm outline-none placeholder:text-slate-400 text-slate-900 bg-transparent"
              autoFocus
            />
            {query && (
              <button
                onClick={() => setQuery('')}
                className="text-slate-400 hover:text-slate-600"
                type="button"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Results count */}
          <div className="px-3 py-1.5 text-[11px] text-slate-400 border-b border-slate-50">
            {filtered.length === staffList.length
              ? `${staffList.length} carers`
              : `${filtered.length} of ${staffList.length} carers`}
          </div>

          {/* List */}
          {filtered.length === 0 ? (
            <div className="px-3 py-6 text-center text-sm text-slate-500">
              No carer found for &ldquo;{query}&rdquo;
            </div>
          ) : (
            <ul
              ref={listRef}
              className="max-h-56 overflow-y-auto py-1"
              role="listbox"
            >
              {filtered.map((member, idx) => {
                const isSelected = member.name === value;
                const isHighlighted = idx === highlighted;
                return (
                  <li
                    key={member.id}
                    data-index={idx}
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => handleSelect(member)}
                    onMouseEnter={() => setHighlighted(idx)}
                    className={`
                      flex items-center justify-between px-3 py-2 cursor-pointer text-sm transition-colors
                      ${isHighlighted ? 'bg-blue-50 text-blue-900' : 'text-slate-800 hover:bg-slate-50'}
                    `}
                  >
                    <span className="font-medium truncate flex-1">{member.name}</span>
                    <span className={`text-xs ml-2 flex-shrink-0 ${isHighlighted ? 'text-blue-400' : 'text-slate-400'}`}>
                      #{member.id}
                    </span>
                    {isSelected && <CheckCircle2 className="w-3.5 h-3.5 ml-1.5 text-blue-500 flex-shrink-0" />}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
