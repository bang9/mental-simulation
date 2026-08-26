import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLang, useT } from '../i18n';
import type { Dict } from '../i18n';
import { PROFILE_META } from '../lib/axisMeta';
import { encodeResult } from '../lib/share';
import { deleteResult, loadResults } from '../lib/storage';
import type { AssessmentResult } from '../lib/types';
import { useSession } from '../state/session';
import { MiniRadar } from '../components/results/ScoreRadar';
import { formatDateTime, meanIndex } from '../components/results/metrics';

const T: Dict<{
  title: string;
  subtitle: (n: number) => string;
  index: string;
  open: (name: string, when: string) => string;
  delete: (name: string, when: string) => string;
  confirm: string;
  confirmYes: string;
  confirmNo: string;
  emptyTitle: string;
  emptyBody: string;
  cta: string;
}> = {
  en: {
    title: 'Past runs',
    subtitle: (n) => (n === 1 ? '1 run saved on this device.' : `${n} runs saved on this device.`),
    index: 'Index',
    open: (name, when) => `Open ${name} from ${when}`,
    delete: (name, when) => `Delete ${name} from ${when}`,
    confirm: 'Delete this run?',
    confirmYes: 'Delete',
    confirmNo: 'Keep',
    emptyTitle: 'No runs yet',
    emptyBody: 'Finish the assessment once and your profile will show up here.',
    cta: 'Start the assessment',
  },
  ko: {
    title: '지난 기록',
    subtitle: (n) => `이 기기에 ${n}개가 저장돼 있어요.`,
    index: '지수',
    open: (name, when) => `${when}에 받은 ${name} 결과 열기`,
    delete: (name, when) => `${when}에 받은 ${name} 결과 삭제`,
    confirm: '이 기록을 지울까요?',
    confirmYes: '지우기',
    confirmNo: '그대로 두기',
    emptyTitle: '아직 기록이 없어요',
    emptyBody: '평가를 한 번 끝내면 프로필이 여기에 쌓여요.',
    cta: '평가 시작하기',
  },
};

function TrashIcon() {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4 6h16M9 6V4h6v2M7 6l1 14h8l1-14M10 11v5M14 11v5" />
    </svg>
  );
}

export default function History() {
  const t = useT(T);
  const { lang } = useLang();
  const profiles = useT(PROFILE_META);
  const navigate = useNavigate();
  const startSession = useSession((s) => s.startSession);

  const [results, setResults] = useState<AssessmentResult[]>(() =>
    [...loadResults()].sort((a, b) => b.at - a.at),
  );
  const [confirming, setConfirming] = useState<number | null>(null);

  // A pending confirm should not linger; drop it if the person moves on.
  useEffect(() => {
    if (confirming === null) return;
    const timer = window.setTimeout(() => setConfirming(null), 6000);
    return () => clearTimeout(timer);
  }, [confirming]);

  const open = useCallback(
    // `mine=1` marks this as a run from this device's own history, so Results
    // does not mistake the decoded payload for someone else's shared link.
    (result: AssessmentResult) => navigate(`/result?d=${encodeResult(result)}&mine=1`),
    [navigate],
  );

  const remove = useCallback((at: number) => {
    deleteResult(at);
    setResults((prev) => prev.filter((r) => r.at !== at));
    setConfirming(null);
  }, []);

  const begin = useCallback(() => {
    startSession();
    navigate('/run');
  }, [navigate, startSession]);

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
      <header className="mb-7">
        <div aria-hidden="true" className="flex gap-1">
          <span className="h-1 w-6 rounded-full bg-cube-red" />
          <span className="h-1 w-6 rounded-full bg-cube-yellow" />
          <span className="h-1 w-6 rounded-full bg-cobalt" />
        </div>
        <h1 className="mt-4 font-display text-3xl font-700 tracking-tight sm:text-4xl">
          {t.title}
        </h1>
        {results.length > 0 && (
          <p className="mt-2 text-sm text-muted">{t.subtitle(results.length)}</p>
        )}
      </header>

      {results.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line bg-surface px-6 py-14 text-center">
          <div aria-hidden="true" className="mx-auto flex w-fit gap-1">
            <span className="h-1 w-6 rounded-full bg-cube-red" />
            <span className="h-1 w-6 rounded-full bg-cube-yellow" />
            <span className="h-1 w-6 rounded-full bg-cobalt" />
          </div>
          <h2 className="mt-5 font-display text-xl font-600 tracking-tight">{t.emptyTitle}</h2>
          <p className="mx-auto mt-2 max-w-sm text-sm text-muted">{t.emptyBody}</p>
          <button
            type="button"
            onClick={begin}
            className="mt-6 rounded-xl bg-cobalt px-5 py-3 font-display text-sm font-600 text-white transition-transform hover:scale-[1.02] active:scale-[0.98]"
          >
            {t.cta}
          </button>
        </div>
      ) : (
        <ul className="flex flex-col gap-2.5">
          {results.map((result) => {
            const name = profiles[result.profile].name;
            const when = formatDateTime(result.at, lang);
            const pending = confirming === result.at;
            return (
              <li
                key={result.at}
                onKeyDown={(e) => {
                  if (e.key === 'Escape' && pending) setConfirming(null);
                }}
                className={`flex items-center gap-3 rounded-xl border bg-surface p-3 transition-colors ${
                  pending ? 'border-cube-red' : 'border-line hover:border-muted/40'
                }`}
              >
                {pending ? (
                  <>
                    <p className="flex-1 pl-1 text-sm">
                      <span className="font-display font-600">{t.confirm}</span>{' '}
                      <span className="text-muted">{name}</span>
                    </p>
                    <button
                      type="button"
                      onClick={() => remove(result.at)}
                      className="rounded-lg bg-cube-red px-3 py-2 font-display text-xs font-600 text-white"
                    >
                      {t.confirmYes}
                    </button>
                    <button
                      type="button"
                      autoFocus
                      onClick={() => setConfirming(null)}
                      className="rounded-lg border border-line px-3 py-2 font-display text-xs font-600 text-ink"
                    >
                      {t.confirmNo}
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => open(result)}
                      aria-label={t.open(name, when)}
                      className="flex flex-1 cursor-pointer items-center gap-4 rounded-lg p-1 text-left"
                    >
                      <MiniRadar scores={result.scores} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-display text-[15px] font-600 tracking-tight">
                          {name}
                        </span>
                        <span className="mt-0.5 block font-mono text-[11px] text-muted">
                          {when}
                        </span>
                      </span>
                      <span className="shrink-0 text-right">
                        <span className="block font-mono text-lg tabular-nums text-cobalt">
                          {meanIndex(result.scores)}
                        </span>
                        <span className="block font-mono text-[10px] tracking-widest text-muted uppercase">
                          {t.index}
                        </span>
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirming(result.at)}
                      aria-label={t.delete(name, when)}
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-muted transition-colors hover:bg-paper hover:text-cube-red"
                    >
                      <TrashIcon />
                    </button>
                  </>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
