# Mental Simulation Lab — Design & Implementation Spec

A web assessment that measures **mental simulation** — how well someone builds, holds,
and manipulates internal models. Origin: a conversation exploring whether spatial
imagery, working memory, and "running systems in your head" are one general ability.
Audience: dev teams testing each other for fun. Flow: **explain/onboard → assess → results + share + save**.

## Stack & conventions

- Vite 7 + React 19 + TypeScript (strict), Tailwind CSS v4 (CSS-first, tokens in `src/styles/global.css`)
- three.js via `@react-three/fiber` v9 + `@react-three/drei` (3D only where it earns its place)
- `zustand` session store (`src/state/session.ts`), `react-router-dom` v7 **HashRouter**
- No other new dependencies without strong reason.
- TypeScript: no `any`, no non-null `!` unless provably safe. `npx tsc --noEmit` must pass.
- **Do not run `npm run build` / dev servers while other agents are working** — write correct code; integration verifies.

## i18n (en/ko, both always)

Feature-local dictionaries, resolved by `useT` from `src/i18n`:

```tsx
import { useT, type Dict } from '../../i18n';
const T: Dict<{ title: string }> = { en: { title: '...' }, ko: { title: '...' } };
const t = useT(T);
```

- Every user-visible string goes through this. No hardcoded single-language text.
- Korean copy must read like a fluent native wrote it — spoken register, not stiff translationese.
- Shared axis/profile copy already exists in `src/lib/axisMeta.ts` — reuse, don't duplicate.

## Design system

Identity: **"the inner workspace"** — a clean lab where the test cube (red/blue/yellow,
from the original conversation) is the brand. Light mode default, dark supported via
`data-theme` (Tailwind `dark:` variant is wired to it).

- Colors: **only** semantic tokens — `bg-paper`, `bg-surface`, `text-ink`, `text-muted`,
  `border-line`, `bg-cobalt` (primary), `bg-cobalt-soft`, `bg-cube-red`, `bg-cube-yellow`,
  `bg-good`. Never raw hex in components (three.js materials may use hex; pick from:
  cobalt `#2545D9` (dark-mode cobalt `#6C84FF`), red `#DD3D3D`, yellow `#EAAB00`,
  ink `#171A21`, plus neutral greys).
- Type: `font-display` (Space Grotesk) for headings/numbers, `font-sans` (IBM Plex Sans/KR)
  for body, `font-mono` (IBM Plex Mono) for data/labels/eyebrows. Eyebrow style:
  `font-mono text-xs tracking-widest uppercase`.
- Shape language: `rounded-xl`/`rounded-2xl` cards, 1px `border-line` borders, generous
  whitespace, no drop-shadow soup (at most `shadow-sm`).
- Motion: purposeful only (answer feedback, staggered reveals, radar draw-in). Respect
  `prefers-reduced-motion` (global CSS already kills transitions).
- Copy tone: plain, direct, sentence case, no emoji, no exclamation marks. Buttons say
  what they do ("Start module", not "Go!").
- Accessibility floor: visible focus (global), labeled icon buttons, keyboard operable,
  hit targets ≥ 40px in tests.

## Core contracts (read these files first)

- `src/lib/types.ts` — `AxisId`, `TrialOutcome`, `ModuleOutcome`, `ModuleRunnerProps`, `ModuleDef`
- `src/lib/rng.ts` — seeded RNG; **all trial generation must be pure in the seed**
- `src/lib/scoring.ts`, `src/lib/share.ts`, `src/lib/storage.ts`
- `src/lib/axisMeta.ts` — axis + profile copy (en/ko)
- `src/components/ui/trial.tsx` — shared trial UI: `ProblemPanel` (the always-visible
  problem/spec panel), `TrialHeader`, `OptionCard`, `FeedbackFlash`. **All modules use
  these** so the assessment feels like one instrument. `MemorizeBar` and `Veil` are
  deprecated leftovers from the old memorize/hide flow — do not use them in new work.
- `src/pages/Assessment.tsx` — orchestrates modules; each module gets `seed` and calls
  `onComplete(outcome)` exactly once, with one `TrialOutcome` per trial.

### Module shape

Each module lives in `src/modules/<id>/` and exports `<id>Module: ModuleDef` from
`index.tsx` (replace the stub; keep `id` and update `trialCount`/`baselineRtMs` to match
reality).

**The always-visible principle.** Nothing is hidden from the participant. The problem —
starting state, the changes to apply, the question — stays on screen inside `ProblemPanel`
for the entire trial. The only thing that is never shown is the participant's own
intermediate state: they must run the changes in their head rather than reading a result
off the screen. There is no memorize phase and no veil (the cognitive-flexibility module is
the exception to the whole shape: it is a speeded rule-switch task, not a simulation).

Trial loop pattern: generate all trials up-front from `createRng(seed)` → for each:
**problem + options render together → answer → 600ms feedback → next**. `rtMs` is measured
from trial render to answer — since the spec is visible the whole time, the measurement is
how long the mental simulation took. Difficulty ramps 1→3 across trials and is recorded per trial.
**Generators must guarantee exactly one correct option and visibly distinct distractors**
(compare canonical states, not references).

## Result semantics

- Per-axis accuracy: difficulty-weighted correctness (see `scoring.ts`).
- Per-axis time: median correct-trial response time vs `baselineRtMs`; fewer than two correct
  answers is reported as insufficient data.
- Per-axis composite: 80% accuracy + 20% time. When timing data is insufficient, accuracy is
  used alone rather than making a one-trial speed estimate.
- Results show composite analysis first, then separate accuracy and time analyses.
- Profile types: simulator / navigator / architect / transformer / orchestrator / allrounder
  / apprentice (flat but low — balanced is only reported as a strength above a level floor).
- Results save to localStorage automatically; share = URL (`/#/result?d=…`), Web Share,
  and a downloadable PNG card. History page lists past runs.

## Honesty note (must appear in onboarding + results)

This is a self-experiment for fun, not a standardized psychometric instrument. Say so
plainly once in onboarding and once, smaller, on the results page.
