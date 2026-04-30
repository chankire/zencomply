/**
 * Learned Name Equivalences
 *
 * When a user confirms a Smart Merge (e.g. "Laura Graur" = "Laurentiu Graur"),
 * we store all variant names that were merged into the canonical name.
 *
 * On future uploads, if Claude extracts a name we've seen before, we
 * automatically assign the correct canonical name — zero user effort.
 *
 * This is org-specific memory: it learns from *your* carers, *your* scanner's
 * OCR errors, *your* naming conventions. Compounds over time.
 */

import { getCurrentUser } from './demo-auth';

const LEARNED_MERGES_KEY_PREFIX = 'zencomplyai_learned_merges_';

function getMergesKey(): string {
  if (typeof window === 'undefined') return LEARNED_MERGES_KEY_PREFIX + 'guest';
  const user = getCurrentUser();
  if (!user) return LEARNED_MERGES_KEY_PREFIX + 'guest';
  return LEARNED_MERGES_KEY_PREFIX + user.email.replace(/[^a-z0-9]/gi, '_').toLowerCase();
}

export interface LearnedMerge {
  id: string;
  canonical: string;    // The verified correct carer name
  variants: string[];   // All known OCR/format variants for this person
  confirmedAt: string;  // ISO timestamp of when the user confirmed the merge
}

export function getLearnedMerges(): LearnedMerge[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(getMergesKey());
    return raw ? (JSON.parse(raw) as LearnedMerge[]) : [];
  } catch {
    return [];
  }
}

function saveLearnedMerges(merges: LearnedMerge[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(getMergesKey(), JSON.stringify(merges));
  } catch (error) {
    console.error('Failed to save learned merges:', error);
  }
}

/**
 * Record a confirmed merge — adds all variant names as known aliases
 * for `canonical`. Merges with any existing entry for this canonical name.
 */
export function addLearnedMerge(canonical: string, variants: string[]): void {
  const merges = getLearnedMerges();
  const canonicalLower = canonical.toLowerCase().trim();

  const existing = merges.find(m => m.canonical.toLowerCase() === canonicalLower);
  if (existing) {
    const existingLower = existing.variants.map(v => v.toLowerCase());
    const newVariants = variants.filter(
      v => v.toLowerCase() !== canonicalLower && !existingLower.includes(v.toLowerCase())
    );
    existing.variants = [...existing.variants, ...newVariants];
  } else {
    merges.push({
      id: `merge_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      canonical,
      variants: variants.filter(v => v.toLowerCase() !== canonicalLower),
      confirmedAt: new Date().toISOString(),
    });
  }

  saveLearnedMerges(merges);
}

/**
 * Given an AI-extracted name, return the canonical carer name if this
 * person has been confirmed via Smart Merge before. Returns null if unknown.
 *
 * Exact match only — fuzzy matching happens at the cluster detection stage.
 * Keeping this deterministic ensures 100% accuracy on auto-assignments.
 */
export function lookupCanonical(extractedName: string): string | null {
  if (!extractedName) return null;
  const merges = getLearnedMerges();
  const normalised = extractedName.toLowerCase().trim();

  for (const merge of merges) {
    if (merge.canonical.toLowerCase() === normalised) return merge.canonical;
    if (merge.variants.some(v => v.toLowerCase() === normalised)) return merge.canonical;
  }
  return null;
}
