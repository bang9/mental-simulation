/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { loadPref, savePref } from '../lib/storage';

export type Lang = 'en' | 'ko';

/**
 * Every feature keeps its own strings next to its code as a `Dict<T>`
 * ({ en: {...}, ko: {...} }) and reads them with `useT(dict)`.
 * This context only carries the active language.
 */
export type Dict<T> = Record<Lang, T>;

interface LangContextValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
}

const LangContext = createContext<LangContextValue | null>(null);

function detectLang(): Lang {
  const saved = loadPref('ms.lang');
  if (saved === 'en' || saved === 'ko') return saved;
  return navigator.language?.toLowerCase().startsWith('ko') ? 'ko' : 'en';
}

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(detectLang);
  // Keep <html lang> in sync, including the initial detected language —
  // it drives screen-reader pronunciation and the Korean font stack.
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    savePref('ms.lang', next);
  }, []);
  const value = useMemo(() => ({ lang, setLang }), [lang, setLang]);
  return <LangContext.Provider value={value}>{children}</LangContext.Provider>;
}

export function useLang(): LangContextValue {
  const ctx = useContext(LangContext);
  if (!ctx) throw new Error('useLang must be used inside LangProvider');
  return ctx;
}

/** Resolve a feature dictionary against the active language. */
export function useT<T>(dict: Dict<T>): T {
  return dict[useLang().lang];
}
