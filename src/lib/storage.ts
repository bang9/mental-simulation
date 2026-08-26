import type { AssessmentResult } from './types';

const RESULTS_KEY = 'ms.results.v1';
const MAX_SAVED = 50;

function safeGet(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSet(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // storage unavailable (private mode etc.) — saving is best-effort
  }
}

export function loadResults(): AssessmentResult[] {
  const raw = safeGet(RESULTS_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as AssessmentResult[];
    return Array.isArray(parsed) ? parsed.filter((r) => r && (r.v === 1 || r.v === 2)) : [];
  } catch {
    return [];
  }
}

export function saveResult(result: AssessmentResult): void {
  const all = [result, ...loadResults()].slice(0, MAX_SAVED);
  safeSet(RESULTS_KEY, JSON.stringify(all));
}

export function deleteResult(at: number): void {
  safeSet(RESULTS_KEY, JSON.stringify(loadResults().filter((r) => r.at !== at)));
}

export function loadPref(key: 'ms.lang' | 'ms.theme'): string | null {
  return safeGet(key);
}

export function savePref(key: 'ms.lang' | 'ms.theme', value: string): void {
  safeSet(key, value);
}
