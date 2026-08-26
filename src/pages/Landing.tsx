import { useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { HeroScene } from '../components/three/HeroScene';
import { useT } from '../i18n';
import type { Dict } from '../i18n';
import { AXIS_META } from '../lib/axisMeta';
import { loadResults } from '../lib/storage';
import { AXIS_IDS } from '../lib/types';
import type { ScoreAxisId } from '../lib/types';
import { useSession } from '../state/session';

/* ------------------------------------------------------------------ copy */

interface Step {
  kicker: string;
  body: string;
}

interface LandingCopy {
  eyebrow: string;
  headA: string;
  headB: string;
  sub: string;
  start: string;
  meta: string;
  history: string;
  scroll: string;

  measuresEyebrow: string;
  measuresTitle: string;
  measuresP1: string;
  measuresP2: string;
  measuresP3: string;
  loop: [string, string, string, string];
  pullQuote: string;

  axesEyebrow: string;
  axesTitle: string;
  axesSub: string;
  derivedTitle: string;
  derivedTag: string;
  derivedNote: string;

  howEyebrow: string;
  howTitle: string;
  howSub: string;
  steps: [Step, Step, Step, Step];
  stepLabel: (n: number) => string;
  howNote: string;

  beforeEyebrow: string;
  beforeTitle: string;
  checklist: [string, string, string, string];
  honestyTag: string;
  honesty: string;

  ctaTitle: string;
  ctaSub: string;
}

const T: Dict<LandingCopy> = {
  en: {
    eyebrow: 'A test of the inner workspace',
    headA: 'How well do you run the world',
    headB: 'in your head?',
    sub: 'Every hard problem gets solved twice — once in your head, then once for real. This is a six-part measurement of how well you build an internal model, hold it steady, and push it forward.',
    start: 'Start the assessment',
    meta: '6 modules · ~12 min',
    history: 'View history',
    scroll: 'Read first',

    measuresEyebrow: 'What this measures',
    measuresTitle: 'What "mental simulation" actually means',
    measuresP1:
      'Watch someone take on a hard problem and you will catch it: before they touch anything, they build a small copy of the situation in their head, hold it still, change one thing, and read off what happens. Generate, hold, transform, predict. That loop is mental simulation, and almost everything difficult runs on it.',
    measuresP2:
      'It is not the same thing as seeing pictures in your mind. Plenty of people report vivid mental imagery and still lose a cube after two rotations; plenty of people report almost no imagery at all and rotate it perfectly. Vividness is how the model feels. What this test measures is what the model can do.',
    measuresP3:
      'Six modules put six different kinds of load on that loop. The shape is always the same: the problem stays in front of you, the changes only happen in your head, and you report where they landed.',
    loop: ['Generate', 'Hold', 'Transform', 'Predict'],
    pullQuote: 'Vividness is how the model feels. This measures what the model can do.',

    axesEyebrow: 'The six axes',
    axesTitle: 'Six ways to load the same loop',
    axesSub: 'One module per axis. Together they draw your profile.',
    derivedTitle: 'Composite · accuracy · time',
    derivedTag: 'Result layers',
    derivedNote: 'Each axis gets a composite score: 80% accuracy and 20% correct-answer speed. The result then unpacks accuracy and time separately below it.',

    howEyebrow: 'How it works',
    howTitle: 'How a single trial runs',
    howSub: 'Every module, every difficulty level, the same four beats.',
    steps: [
      {
        kicker: 'Read the setup',
        body: 'The starting state and the changes to make appear together — shapes, a cube, a few lines of code, a schedule.',
      },
      {
        kicker: 'Build the model',
        body: 'Turn what you read into something you can hold: a picture, a list of values, an order. Nothing to click yet.',
      },
      {
        kicker: 'Run it in your head',
        body: 'Apply the changes one by one. The setup never leaves the screen — your head is the only place the state actually changes.',
      },
      {
        kicker: 'Answer',
        body: 'Say where your model ended up. Exactly one of the options matches.',
      },
    ],
    stepLabel: (n) => `STEP ${n}`,
    howNote:
      'Both the answer and how long it took are recorded — the problem is right there, so how fast you can run it is part of the measurement. Difficulty climbs from 1 to 3 inside each module, and speed only counts on the trials you got right.',

    beforeEyebrow: 'Before you start',
    beforeTitle: 'Four things worth setting up',
    checklist: [
      'A quiet spot. Sound off, phone face down.',
      'About twelve minutes, uninterrupted. There is no pause button.',
      'A desktop with a keyboard is nicer, especially for the last module.',
      'Do not write it out or trace it with a finger. Run it in your head — that is the whole game.',
    ],
    honestyTag: 'Read this once',
    honesty:
      'Plainly: this is a self-experiment built for fun, not a standardized psychometric instrument. No norms, no validation study, no clinical meaning. A low score is a bad ten minutes, not a verdict.',

    ctaTitle: 'Ready to run it?',
    ctaSub: 'Six modules, about twelve minutes. Results stay on this device unless you choose to share them.',
  },
  ko: {
    eyebrow: '머릿속 작업공간 테스트',
    headA: '머릿속에서 세계를 얼마나 잘',
    headB: '돌릴 수 있나요?',
    sub: '어려운 문제는 늘 두 번 풀립니다. 먼저 머릿속에서, 그다음에 실제로요. 내부 모델을 만들고, 흔들리지 않게 붙잡고, 앞으로 굴리는 능력을 여섯 갈래로 재봅니다.',
    start: '평가 시작하기',
    meta: '6개 모듈 · 약 12분',
    history: '기록 보기',
    scroll: '먼저 읽어보기',

    measuresEyebrow: '무엇을 재나요',
    measuresTitle: '"멘탈 시뮬레이션"이 뭔지부터',
    measuresP1:
      '어려운 문제를 붙든 사람을 가만히 보면 보입니다. 손대기 전에 먼저 머릿속에 상황의 작은 복제본을 만들고, 그걸 붙잡아 둔 채로 한 군데를 바꾸고, 무슨 일이 생기는지 읽어냅니다. 만들고, 붙잡고, 변형하고, 예측하고. 이 고리가 멘탈 시뮬레이션이고, 어려운 일은 거의 다 이 위에서 돌아갑니다.',
    measuresP2:
      '머릿속에 그림이 선명하게 보이는 것과는 다른 얘기예요. 이미지가 아주 또렷하다는 사람도 큐브를 두 번 돌리면 놓치고, 이미지가 거의 안 보인다는 사람이 정확히 돌려내기도 합니다. 선명함은 모델이 어떻게 느껴지느냐의 문제고, 이 테스트가 재는 건 그 모델로 무엇을 할 수 있느냐입니다.',
    measuresP3:
      '여섯 개 모듈이 이 고리에 각각 다른 종류의 부담을 겁니다. 방식은 늘 같아요. 문제는 계속 눈앞에 있고, 변화는 머릿속에서만 일어나고, 어디에 도착했는지를 답합니다.',
    loop: ['만들기', '붙잡기', '변형하기', '예측하기'],
    pullQuote: '선명함은 모델이 어떻게 느껴지는지고, 이 테스트가 재는 건 그 모델로 뭘 할 수 있는지입니다.',

    axesEyebrow: '여섯 개의 축',
    axesTitle: '같은 고리에 부담을 거는 여섯 가지 방식',
    axesSub: '축 하나에 모듈 하나. 여섯 개가 모여 프로필이 됩니다.',
    derivedTitle: '종합 · 정확도 · 시간',
    derivedTag: '결과 구성',
    derivedNote: '각 축의 종합 점수는 정확도 80%와 정답 문제의 시간 20%를 합칩니다. 결과 아래에서는 정확도와 시간을 다시 따로 풀어 보여줍니다.',

    howEyebrow: '진행 방식',
    howTitle: '문제 하나가 굴러가는 방식',
    howSub: '어떤 모듈이든, 어떤 난이도든 네 박자는 똑같습니다.',
    steps: [
      {
        kicker: '문제 읽기',
        body: '시작 상태와 적용할 변화가 함께 나옵니다. 도형이든 큐브든 코드 몇 줄이든 일정표든요.',
      },
      {
        kicker: '머릿속에 모델 세우기',
        body: '방금 읽은 걸 붙잡을 수 있는 형태로 만드세요. 그림이든 값 목록이든 순서든. 아직 누를 건 없습니다.',
      },
      {
        kicker: '머릿속에서 굴리기',
        body: '변화를 하나씩 적용합니다. 문제는 화면에서 사라지지 않아요. 상태가 실제로 바뀌는 곳은 당신 머릿속뿐입니다.',
      },
      {
        kicker: '답하기',
        body: '모델이 도착한 곳을 고르세요. 맞는 건 정확히 하나입니다.',
      },
    ],
    stepLabel: (n) => `${n}단계`,
    howNote:
      '답과 걸린 시간이 함께 기록됩니다. 문제가 계속 보이는 만큼, 얼마나 빨리 굴려내는지도 측정의 일부예요. 난이도는 모듈 안에서 1에서 3까지 올라가고, 속도는 맞힌 문제에서만 점수에 들어갑니다.',

    beforeEyebrow: '시작하기 전에',
    beforeTitle: '이 네 가지만 맞춰두세요',
    checklist: [
      '조용한 자리에서. 소리는 끄고 휴대폰은 엎어두세요.',
      '12분 정도 끊기지 않게. 일시정지 버튼은 없습니다.',
      '키보드 있는 데스크톱이 편합니다. 특히 마지막 모듈에서요.',
      '적어가며 풀거나 화면에 손가락으로 따라 그리지 마세요. 머릿속에서 굴리는 것 — 그게 이 테스트의 전부입니다.',
    ],
    honestyTag: '한 번만 짚고 갈게요',
    honesty:
      '분명히 해두자면, 이건 재미로 만든 자기 실험이지 표준화된 심리검사가 아닙니다. 규준도 없고, 타당화 연구도 없고, 임상적 의미도 없어요. 점수가 낮게 나왔다면 컨디션 안 좋은 10분이었던 거지 판정이 아닙니다.',

    ctaTitle: '이제 돌려볼까요?',
    ctaSub: '모듈 여섯 개, 약 12분. 결과는 직접 공유하지 않는 한 이 기기에만 남습니다.',
  },
};

/* ----------------------------------------------------------------- motion */

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

/**
 * Staggered scroll reveal. Starts visible when motion is reduced or when
 * IntersectionObserver is missing, so content can never get stuck hidden.
 */
function Reveal({
  children,
  delay = 0,
  className,
  as = 'div',
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
  /** Use `li` when the reveal sits directly inside a list. */
  as?: 'div' | 'li';
}) {
  const [node, setNode] = useState<HTMLElement | null>(null);
  const [shown, setShown] = useState(
    () => prefersReducedMotion() || typeof IntersectionObserver === 'undefined',
  );

  useEffect(() => {
    if (shown || !node) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setShown(true);
          io.disconnect();
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -8% 0px' },
    );
    io.observe(node);
    return () => io.disconnect();
  }, [shown, node]);

  const style = {
    opacity: shown ? 1 : 0,
    transform: shown ? 'none' : 'translateY(16px)',
    transition:
      'opacity 700ms cubic-bezier(0.2,0.7,0.3,1), transform 700ms cubic-bezier(0.2,0.7,0.3,1)',
    transitionDelay: `${delay}ms`,
  };

  if (as === 'li') {
    return (
      <li ref={setNode} className={className} style={style}>
        {children}
      </li>
    );
  }
  return (
    <div ref={setNode} className={className} style={style}>
      {children}
    </div>
  );
}

/* ----------------------------------------------------------------- glyphs */

function Svg({ children }: { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="22"
      height="22"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.4}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

/** One hand-drawn mark per axis — same stroke weight, same 24px box. */
function AxisGlyph({ id }: { id: ScoreAxisId }) {
  switch (id) {
    case 'workspace': // slots held in parallel, one lifted out for editing
      return (
        <Svg>
          <rect x="2.8" y="3" width="7" height="7" rx="1.6" />
          <rect x="2.8" y="14" width="7" height="7" rx="1.6" />
          <rect x="14.2" y="14" width="7" height="7" rx="1.6" />
          <rect
            x="13.4"
            y="2.2"
            width="7"
            height="7"
            rx="1.6"
            transform="rotate(14 16.9 5.7)"
            fill="currentColor"
            fillOpacity="0.16"
          />
        </Svg>
      );
    case 'spatial': // isometric cube mid-rotation
      return (
        <Svg>
          <path d="M12 3.2 20 7.6v8.8L12 20.8 4 16.4V7.6Z" />
          <path d="M12 11.6 4 7.6M12 11.6l8-4M12 11.6v9.2" />
          <path d="M3.2 4.6a9 9 0 0 1 2.6-2" strokeOpacity="0.55" />
        </Svg>
      );
    case 'sequential': // state carried up a staircase of updates
      return (
        <Svg>
          <path d="M2.8 19.4h5.1v-4.6H13v-4.6h5.1V5.6h3.1" />
          <circle cx="7.9" cy="14.8" r="1.5" fill="currentColor" stroke="none" />
          <circle cx="13" cy="10.2" r="1.5" fill="currentColor" stroke="none" />
          <circle cx="18.1" cy="5.6" r="1.5" fill="currentColor" stroke="none" />
        </Svg>
      );
    case 'temporal': // gantt bars crossed by a playhead
      return (
        <Svg>
          <rect x="2.6" y="4.4" width="10" height="3.4" rx="1.7" />
          <rect x="7.2" y="10.3" width="12.2" height="3.4" rx="1.7" />
          <rect x="4.6" y="16.2" width="8.4" height="3.4" rx="1.7" />
          <path d="M15.6 2.4v19.2" strokeDasharray="2.4 2" strokeOpacity="0.7" />
        </Svg>
      );
    case 'relational': // a hub tying three nodes together
      return (
        <Svg>
          <path d="M12 4.6v6.6M12 11.2 4.9 17M12 11.2 19.1 17M4.9 17h14.2" strokeOpacity="0.75" />
          <circle cx="12" cy="3.6" r="1.9" fill="currentColor" stroke="none" />
          <circle cx="4.5" cy="17.8" r="1.9" fill="currentColor" stroke="none" />
          <circle cx="19.5" cy="17.8" r="1.9" fill="currentColor" stroke="none" />
          <circle cx="12" cy="11.4" r="1.6" />
        </Svg>
      );
    case 'flexibility': // the track forks, the old branch goes dashed
      return (
        <Svg>
          <path d="M2.6 12h4.6c3.4 0 3.4-6 6.8-6h4" />
          <path d="M18 3.6 21.4 6 18 8.4" />
          <path d="M2.6 12h4.6c3.4 0 3.4 6 6.8 6h5.4" strokeDasharray="2.4 2.2" strokeOpacity="0.45" />
        </Svg>
      );
    case 'efficiency': // a gauge needle
      return (
        <Svg>
          <path d="M3.2 18.4a8.8 8.8 0 0 1 17.6 0" />
          <path d="M12 18.4 17 12.6" />
          <circle cx="12" cy="18.4" r="1.5" fill="currentColor" stroke="none" />
        </Svg>
      );
  }
}

/** Wider mini-diagrams for the four-beat mechanic strip. */
function StepGlyph({ step }: { step: 0 | 1 | 2 | 3 }) {
  const common = {
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.3,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  };
  return (
    <svg viewBox="0 0 56 32" width="56" height="32" aria-hidden="true" {...common}>
      {step === 0 && (
        <>
          <rect x="4" y="5" width="11" height="11" rx="2" />
          <rect x="19" y="5" width="11" height="11" rx="2" />
          <rect x="34" y="5" width="11" height="11" rx="2" />
          <path d="M4 22h47M4 27h31" strokeOpacity="0.4" />
        </>
      )}
      {step === 1 && (
        <>
          <rect x="4" y="5" width="47" height="22" rx="3" strokeOpacity="0.35" />
          <path d="M9 11h15M9 16h11M9 21h13" strokeOpacity="0.3" />
          <circle cx="40" cy="16" r="7.5" strokeDasharray="2.5 2.5" />
          <rect x="36.5" y="12.5" width="7" height="7" rx="1.5" />
        </>
      )}
      {step === 2 && (
        <>
          <rect x="4" y="5" width="47" height="22" rx="3" strokeOpacity="0.35" />
          <path d="M17 21a11 11 0 1 1 15-4" />
          <path d="M28.5 20.5 32.5 17l1.5 4.4" />
        </>
      )}
      {step === 3 && (
        <>
          <rect x="4" y="4" width="21" height="10" rx="2" strokeOpacity="0.45" />
          <rect x="4" y="18" width="21" height="10" rx="2" strokeOpacity="0.45" />
          <rect x="30" y="18" width="21" height="10" rx="2" strokeOpacity="0.45" />
          <rect x="30" y="4" width="21" height="10" rx="2" />
          <path d="M36 9.2l3 3 6.5-6.6" strokeWidth="1.7" />
        </>
      )}
    </svg>
  );
}

function CheckMark() {
  return (
    <svg
      viewBox="0 0 16 16"
      width="16"
      height="16"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M3 8.4 6.3 11.7 13 4.6" />
    </svg>
  );
}

/* --------------------------------------------------------------- sections */

function SectionHead({
  index,
  eyebrow,
  title,
  sub,
}: {
  index: string;
  eyebrow: string;
  title: string;
  sub?: string;
}) {
  return (
    <div className="max-w-2xl">
      <div className="flex items-center gap-3">
        <span className="font-mono text-xs tracking-widest text-cobalt">{index}</span>
        <span className="h-px w-8 bg-line" />
        <span className="font-mono text-xs tracking-widest text-muted uppercase">{eyebrow}</span>
      </div>
      <h2 className="mt-5 font-display text-[1.75rem] leading-[1.15] font-700 tracking-tight sm:text-[2.1rem]">
        {title}
      </h2>
      {sub ? <p className="mt-3 text-[15px] text-muted">{sub}</p> : null}
    </div>
  );
}

function StartButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="rounded-xl bg-cobalt px-7 py-3.5 font-display text-[15px] font-600 text-white transition-transform hover:scale-[1.02] active:scale-[0.98]"
    >
      {label}
    </button>
  );
}

/* ------------------------------------------------------------------ page */

export default function Landing() {
  const t = useT(T);
  const meta = useT(AXIS_META);
  const navigate = useNavigate();
  const startSession = useSession((s) => s.startSession);
  const hasHistory = useMemo(() => loadResults().length > 0, []);

  const begin = () => {
    startSession();
    navigate('/run');
  };

  return (
    <div className="pb-24">
      {/* 01 — hero ------------------------------------------------------ */}
      <section className="relative isolate overflow-hidden border-b border-line">
        <div className="absolute inset-0 opacity-70 lg:opacity-100">
          <HeroScene />
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-60"
          style={{
            backgroundImage: 'radial-gradient(circle at 1px 1px, var(--c-line) 1px, transparent 0)',
            backgroundSize: '28px 28px',
            maskImage: 'linear-gradient(to bottom, black, transparent 72%)',
            WebkitMaskImage: 'linear-gradient(to bottom, black, transparent 72%)',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-paper via-paper/50 to-paper/90 lg:bg-gradient-to-r lg:from-paper lg:via-paper/35 lg:to-transparent"
        />

        <div className="relative mx-auto flex min-h-[calc(100dvh-3.5rem)] max-w-5xl flex-col justify-center px-4 pt-24 pb-44 sm:px-6 lg:py-24">
          <Reveal className="max-w-2xl lg:max-w-[34rem]">
            <p className="font-mono text-xs tracking-widest text-cobalt uppercase">{t.eyebrow}</p>
            <h1 className="mt-6 font-display text-[2.5rem] leading-[1.02] font-700 tracking-[-0.035em] sm:text-6xl lg:text-[4.25rem]">
              {t.headA}{' '}
              <span className="text-cobalt">{t.headB}</span>
            </h1>
            <p className="mt-7 max-w-lg text-[15px] leading-relaxed text-muted sm:text-base">
              {t.sub}
            </p>
            <div className="mt-10 flex flex-wrap items-center gap-x-5 gap-y-4">
              <StartButton label={t.start} onClick={begin} />
              {hasHistory ? (
                <Link
                  to="/history"
                  className="border-b border-line pb-0.5 text-sm text-muted transition-colors hover:border-cobalt hover:text-ink"
                >
                  {t.history}
                </Link>
              ) : null}
            </div>
            <p className="mt-6 font-mono text-xs tracking-wider text-muted">{t.meta}</p>
          </Reveal>

          <div className="pointer-events-none absolute bottom-8 left-4 hidden items-center gap-3 sm:left-6 lg:flex">
            <span className="h-8 w-px bg-line" />
            <span className="font-mono text-[11px] tracking-widest text-muted uppercase">
              {t.scroll}
            </span>
          </div>
        </div>
      </section>

      {/* 02 — what this measures ---------------------------------------- */}
      <section className="mx-auto max-w-5xl px-4 py-24 sm:px-6 sm:py-28">
        <Reveal>
          <SectionHead index="02" eyebrow={t.measuresEyebrow} title={t.measuresTitle} />
        </Reveal>

        <Reveal delay={80}>
          <div className="mt-12 grid gap-x-12 gap-y-6 lg:grid-cols-[1.1fr_0.9fr]">
            <div className="space-y-5 text-[15px] leading-[1.75] text-muted">
              <p>{t.measuresP1}</p>
              <p>{t.measuresP2}</p>
            </div>
            <div className="lg:pt-1">
              <blockquote className="border-l-2 border-cobalt pl-5 font-display text-xl leading-snug font-500 tracking-tight text-ink sm:text-[1.4rem]">
                {t.pullQuote}
              </blockquote>
              <p className="mt-6 text-[15px] leading-[1.75] text-muted">{t.measuresP3}</p>
            </div>
          </div>
        </Reveal>

        <Reveal delay={140}>
          <ol className="mt-14 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-4">
            {t.loop.map((label, i) => (
              <li key={label} className="flex items-center gap-3 bg-surface px-5 py-5">
                <span className="font-mono text-[11px] text-cobalt">{`0${i + 1}`}</span>
                <span className="font-display text-[15px] font-600 tracking-tight">{label}</span>
              </li>
            ))}
          </ol>
        </Reveal>
      </section>

      {/* 03 — the six axes ---------------------------------------------- */}
      <section className="border-y border-line bg-surface/40">
        <div className="mx-auto max-w-5xl px-4 py-24 sm:px-6 sm:py-28">
          <Reveal>
            <SectionHead
              index="03"
              eyebrow={t.axesEyebrow}
              title={t.axesTitle}
              sub={t.axesSub}
            />
          </Reveal>

          <div className="mt-12 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {AXIS_IDS.map((id, i) => (
              <Reveal key={id} delay={60 + i * 55}>
                <article className="h-full rounded-2xl border border-line bg-surface p-5">
                  <div className="flex items-start justify-between">
                    <span className="grid h-10 w-10 place-items-center rounded-xl bg-cobalt-soft text-cobalt">
                      <AxisGlyph id={id} />
                    </span>
                    <span className="font-mono text-[11px] text-muted">
                      {String(i + 1).padStart(2, '0')}
                    </span>
                  </div>
                  <h3 className="mt-5 font-display text-lg font-600 tracking-tight">
                    {meta[id].label}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{meta[id].gist}</p>
                </article>
              </Reveal>
            ))}

            <Reveal delay={60 + AXIS_IDS.length * 55} className="sm:col-span-2 lg:col-span-3">
              <article className="flex flex-col gap-4 rounded-2xl border border-dashed border-line p-5 sm:flex-row sm:items-center sm:gap-6">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-line text-muted">
                  <AxisGlyph id="efficiency" />
                </span>
                <div className="sm:flex-1">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <h3 className="font-display text-base font-600 tracking-tight">
                      {t.derivedTitle}
                    </h3>
                    <span className="rounded-md bg-paper px-2 py-0.5 font-mono text-[10px] tracking-widest text-muted uppercase">
                      {t.derivedTag}
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted">{t.derivedNote}</p>
                </div>
              </article>
            </Reveal>
          </div>
        </div>
      </section>

      {/* 04 — how it works ---------------------------------------------- */}
      <section className="mx-auto max-w-5xl px-4 py-24 sm:px-6 sm:py-28">
        <Reveal>
          <SectionHead index="04" eyebrow={t.howEyebrow} title={t.howTitle} sub={t.howSub} />
        </Reveal>

        <ol className="mt-12 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {t.steps.map((step, i) => (
            <Reveal
              key={step.kicker}
              as="li"
              delay={60 + i * 70}
              className="relative flex h-full flex-col rounded-2xl border border-line bg-surface p-5"
            >
              <span className="text-cobalt">
                <StepGlyph step={i as 0 | 1 | 2 | 3} />
              </span>
              <p className="mt-5 font-mono text-[11px] tracking-widest text-muted">
                {t.stepLabel(i + 1)}
              </p>
              <h3 className="mt-1.5 font-display text-[17px] font-600 tracking-tight">
                {step.kicker}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{step.body}</p>
            </Reveal>
          ))}
        </ol>

        <Reveal delay={140}>
          <p className="mt-8 max-w-2xl border-l-2 border-line pl-5 text-sm leading-relaxed text-muted">
            {t.howNote}
          </p>
        </Reveal>
      </section>

      {/* 05 — before you start ------------------------------------------ */}
      <section className="border-y border-line bg-surface/40">
        <div className="mx-auto max-w-5xl px-4 py-24 sm:px-6 sm:py-28">
          <Reveal>
            <SectionHead index="05" eyebrow={t.beforeEyebrow} title={t.beforeTitle} />
          </Reveal>

          <div className="mt-12 grid gap-10 lg:grid-cols-[1fr_0.85fr] lg:gap-16">
            <ul className="divide-y divide-line border-y border-line">
              {t.checklist.map((item, i) => (
                <Reveal
                  key={item}
                  as="li"
                  delay={50 + i * 60}
                  className="flex items-start gap-4 py-5"
                >
                  <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-cobalt-soft text-cobalt">
                    <CheckMark />
                  </span>
                  <span className="text-[15px] leading-relaxed">{item}</span>
                </Reveal>
              ))}
            </ul>

            <Reveal delay={120}>
              <aside className="rounded-2xl border border-line bg-paper p-6">
                <p className="font-mono text-[11px] tracking-widest text-cube-red uppercase">
                  {t.honestyTag}
                </p>
                <p className="mt-4 text-[15px] leading-[1.75] text-muted">{t.honesty}</p>
              </aside>
            </Reveal>
          </div>
        </div>
      </section>

      {/* 06 — closing CTA ------------------------------------------------ */}
      <section className="mx-auto max-w-5xl px-4 pt-24 sm:px-6 sm:pt-28">
        <Reveal>
          <div className="rounded-2xl border border-line bg-surface px-6 py-14 text-center sm:px-12 sm:py-20">
            <h2 className="font-display text-[2rem] leading-tight font-700 tracking-tight sm:text-[2.6rem]">
              {t.ctaTitle}
            </h2>
            <p className="mx-auto mt-4 max-w-md text-[15px] leading-relaxed text-muted">
              {t.ctaSub}
            </p>
            <div className="mt-9 flex flex-wrap items-center justify-center gap-x-5 gap-y-4">
              <StartButton label={t.start} onClick={begin} />
              {hasHistory ? (
                <Link
                  to="/history"
                  className="border-b border-line pb-0.5 text-sm text-muted transition-colors hover:border-cobalt hover:text-ink"
                >
                  {t.history}
                </Link>
              ) : null}
            </div>
            <p className="mt-6 font-mono text-xs tracking-wider text-muted">{t.meta}</p>
          </div>
        </Reveal>
      </section>
    </div>
  );
}
