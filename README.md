# Mental Simulation Lab

A browser-based self-assessment that measures **mental simulation** — how well you build,
hold, and manipulate models in your head.

It started as a conversation about whether "spatial imagery" and "mental simulation" are
the same thing. Rotating a cube in your mind, carrying four variables through a stack of
update lines, replaying a timeline of dependent tasks — are those one general
ability, or separate skills that happen to feel similar from the inside? This app is the
attempt to make that question concrete: six short tasks, one score per axis, and a profile
that describes the shape of your result rather than ranking you.

The flow is explain → assess → results, with sharing and local history.

## Honest limitations

This is a self-experiment built for fun, not a standardized psychometric instrument.

There are no norms, no validation study, and no clinical meaning. Scores move with sleep,
screen size, input device, and how many times you have played. Difficulty ramps are
hand-tuned rather than calibrated, the trial counts are far too small for a stable
estimate, and "profile types" are a readable summary of six numbers — not a taxonomy that
exists in the literature. Treat a low score as a bad ten minutes, not a verdict. It is a
toy for dev teams to test each other with, and it says so in the app too.

## Stack

- Vite + React 19 + TypeScript (strict)
- Tailwind CSS v4, CSS-first with semantic tokens in `src/styles/global.css`
- three.js via `@react-three/fiber` + `@react-three/drei`, used only where 3D earns its place
- `zustand` for the session store, `react-router-dom` with `HashRouter`
- `oxlint` for linting

## Running it

```bash
npm install
npm run dev      # dev server
npm run build    # typecheck (tsc -b) + production build to dist/
npm run preview  # serve the built output
npm run lint     # oxlint
```

## Modules

Six modules run in order — concrete and visual first, abstract later, the speeded task
last. Each lives in `src/modules/<id>/` and exports a `ModuleDef` consumed by
`src/modules/registry.ts`.

| Axis | Measures | Trials |
| --- | --- | --- |
| Workspace Capacity | How many things you can hold and edit at once | 6 |
| Spatial Simulation | How precisely you rotate and track a 3D object | 6 |
| Sequential Updating | How reliably you carry state through step-by-step changes | 6 |
| Temporal Simulation | How well you replay events and dependencies on a timeline | 6 |
| Relational Reasoning | How well you juggle a network of relations | 6 |
| Cognitive Flexibility | How quickly you drop an old rule for a new one | 28 |

Each axis receives three views in the result: a difficulty-weighted **accuracy score**, a
correct-answer **time score** normalized against that module's expected pace, and a
**composite score** made from 80% accuracy and 20% time. The result page shows the six
composite axes first, then unpacks accuracy and time separately.

Nothing is hidden from you. The problem — the starting state, the changes to apply, the
question — stays on screen for the whole trial; the only thing you cannot see is your own
intermediate state, because the changes have to happen in your head. So both the answer and
how long it took are recorded. The rhythm is the same everywhere — read the problem, run it
mentally, answer, brief feedback — using the shared trial UI in
`src/components/ui/trial.tsx`, so the whole assessment feels like one instrument. (The
Cognitive Flexibility module is the exception: a speeded rule-switch task, not a
simulation.) Trials are generated from a seeded RNG (`src/lib/rng.ts`), so a given seed
always produces the same run.

## Languages and theming

English and Korean are both first-class. Every user-visible string goes through a
feature-local dictionary resolved by `useT` from `src/i18n`; there is no fallback
language, because both are always written. The initial language follows the browser and is
remembered in localStorage.

Light mode is the default and dark mode is supported via a `data-theme` attribute on
`<html>`, which Tailwind's `dark:` variant is wired to. The choice persists in
localStorage. Components use semantic color tokens only (`bg-paper`, `text-ink`,
`border-line`, `bg-cobalt`, and friends) — raw hex appears only in three.js materials and
the canvas share-card renderer, which cannot read Tailwind classes.

Results are saved to localStorage automatically. Sharing works three ways: a URL that
encodes the result, the Web Share API where available, and a downloadable PNG card.

## Deploying

`vite.config.ts` sets `base: './'` and the app uses hash routing, so the built `dist/`
works from any subpath without a server-side rewrite rule — including
`https://<user>.github.io/<repo>/`.

`.github/workflows/deploy.yml` builds and publishes to GitHub Pages on every push to
`main`. To enable it, set Pages to "GitHub Actions" as the source in the repository
settings. Any other static host works too: build, then serve `dist/`.
