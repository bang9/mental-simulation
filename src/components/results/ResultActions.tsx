import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useLang, useT } from '../../i18n';
import type { Dict } from '../../i18n';
import { PROFILE_META } from '../../lib/axisMeta';
import { shareUrl } from '../../lib/share';
import type { AssessmentResult } from '../../lib/types';
import { useSession } from '../../state/session';
import { renderShareCard } from './shareCard';

const T: Dict<{
  share: string;
  copied: string;
  copyFailed: string;
  save: string;
  saving: string;
  imageFailed: string;
  retake: string;
  tryIt: string;
  autosave: string;
  history: string;
  shareText: (name: string) => string;
}> = {
  en: {
    share: 'Share link',
    copied: 'Link copied',
    copyFailed: 'Could not copy the link',
    save: 'Save image',
    saving: 'Drawing…',
    imageFailed: 'Could not draw the image',
    retake: 'Retake',
    tryIt: 'Try it yourself',
    autosave: 'This run is saved on this device.',
    history: 'See past runs',
    shareText: (name) => `My mental simulation profile: ${name}`,
  },
  ko: {
    share: '링크 공유',
    copied: '링크를 복사했어요',
    copyFailed: '링크를 복사하지 못했어요',
    save: '이미지 저장',
    saving: '그리는 중…',
    imageFailed: '이미지를 만들지 못했어요',
    retake: '다시 하기',
    tryIt: '나도 해보기',
    autosave: '이 결과는 이 기기에 저장돼 있어요.',
    history: '지난 기록 보기',
    shareText: (name) => `내 멘탈 시뮬레이션 프로필: ${name}`,
  },
};

const PRIMARY =
  'rounded-xl bg-cobalt px-5 py-3 font-display text-sm font-600 text-white transition-transform hover:scale-[1.02] active:scale-[0.98]';
const SECONDARY =
  'rounded-xl border border-line bg-surface px-5 py-3 font-display text-sm font-600 text-ink transition-colors hover:border-muted/50 disabled:opacity-60';

type Notice = 'copied' | 'copyFailed' | 'imageFailed' | null;

export function ResultActions({ result, shared }: { result: AssessmentResult; shared: boolean }) {
  const { lang } = useLang();
  const t = useT(T);
  const profile = useT(PROFILE_META)[result.profile];
  const navigate = useNavigate();
  const resetSession = useSession((s) => s.resetSession);

  const [notice, setNotice] = useState<Notice>(null);
  const [saving, setSaving] = useState(false);
  const timer = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (timer.current !== null) clearTimeout(timer.current);
    },
    [],
  );

  const flash = useCallback((next: Exclude<Notice, null>) => {
    setNotice(next);
    if (timer.current !== null) clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setNotice(null), 2800);
  }, []);

  const onShare = useCallback(async () => {
    const url = shareUrl(result);
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: 'Mental Simulation Lab', text: t.shareText(profile.name), url });
        return;
      } catch (err) {
        // The viewer dismissed the sheet — that is not a failure, so stay quiet.
        if (err instanceof Error && err.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      flash('copied');
    } catch {
      flash('copyFailed');
    }
  }, [flash, profile.name, result, t]);

  const onSaveImage = useCallback(async () => {
    setSaving(true);
    try {
      const dataUrl = await renderShareCard(result, lang);
      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = 'mental-simulation-profile.png';
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch {
      flash('imageFailed');
    } finally {
      setSaving(false);
    }
  }, [flash, lang, result]);

  const onRetake = useCallback(() => {
    resetSession();
    navigate('/');
  }, [navigate, resetSession]);

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2.5">
        <button type="button" onClick={onShare} className={PRIMARY}>
          {t.share}
        </button>
        <button type="button" onClick={onSaveImage} disabled={saving} className={SECONDARY}>
          {saving ? t.saving : t.save}
        </button>
        {shared ? (
          <Link to="/" className={SECONDARY}>
            {t.tryIt}
          </Link>
        ) : (
          <button type="button" onClick={onRetake} className={SECONDARY}>
            {t.retake}
          </button>
        )}
      </div>

      <p role="status" aria-live="polite" className="mt-3 h-5 font-mono text-xs text-muted">
        {notice === 'copied' && <span className="text-good">{t.copied}</span>}
        {notice === 'copyFailed' && <span className="text-cube-red">{t.copyFailed}</span>}
        {notice === 'imageFailed' && <span className="text-cube-red">{t.imageFailed}</span>}
      </p>

      {!shared && (
        <p className="mt-1 text-[13px] text-muted">
          {t.autosave}{' '}
          <Link to="/history" className="text-cobalt underline underline-offset-2">
            {t.history}
          </Link>
        </p>
      )}
    </div>
  );
}
