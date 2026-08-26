import { Link, useLocation } from 'react-router-dom';
import { useLang, useT } from '../../i18n';
import type { Dict } from '../../i18n';
import { useTheme } from '../../state/theme';

const T: Dict<{ history: string; themeLight: string; themeDark: string }> = {
  en: { history: 'History', themeLight: 'Switch to dark mode', themeDark: 'Switch to light mode' },
  ko: { history: '기록', themeLight: '다크 모드로 전환', themeDark: '라이트 모드로 전환' },
};

/** Wordmark: the cube triad as three stacked squares. */
function CubeMark() {
  return (
    <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">
      <rect x="2" y="2" width="9" height="9" rx="1.5" className="fill-cube-red" />
      <rect x="11" y="6" width="9" height="9" rx="1.5" className="fill-cube-yellow" />
      <rect x="6" y="11" width="9" height="9" rx="1.5" className="fill-cobalt" />
    </svg>
  );
}

export function AppHeader() {
  const { lang, setLang } = useLang();
  const { theme, toggleTheme } = useTheme();
  const t = useT(T);
  const { pathname } = useLocation();
  const inAssessment = pathname === '/run';

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-paper/85 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4 sm:px-6">
        <Link to="/" className="flex items-center gap-2.5 font-display text-[15px] font-600 tracking-tight">
          <CubeMark />
          <span>
            Mental Simulation <span className="text-cobalt">Lab</span>
          </span>
        </Link>
        <nav className="flex items-center gap-1.5 text-sm">
          {!inAssessment && (
            <Link
              to="/history"
              className="inline-flex min-h-10 items-center rounded-md px-2.5 text-muted transition-colors hover:bg-surface hover:text-ink"
            >
              {t.history}
            </Link>
          )}
          <button
            onClick={() => setLang(lang === 'en' ? 'ko' : 'en')}
            className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-md border border-line px-2.5 font-mono text-xs text-muted transition-colors hover:bg-surface hover:text-ink"
            aria-label={lang === 'en' ? '한국어로 전환' : 'Switch to English'}
          >
            {lang === 'en' ? 'KO' : 'EN'}
          </button>
          <button
            onClick={toggleTheme}
            className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-md border border-line px-2.5 text-muted transition-colors hover:bg-surface hover:text-ink"
            aria-label={theme === 'light' ? t.themeLight : t.themeDark}
          >
            {theme === 'light' ? (
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
              </svg>
            ) : (
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4m11.4-11.4 1.4-1.4" />
              </svg>
            )}
          </button>
        </nav>
      </div>
    </header>
  );
}
