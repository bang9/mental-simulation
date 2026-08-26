import { create } from 'zustand';
import type { AssessmentResult, ModuleOutcome } from '../lib/types';
import { randomSeed } from '../lib/rng';

interface SessionState {
  /** Seed for the whole run; each module derives its own from this + index. */
  seed: number;
  /** Index into the module registry of the module currently running. */
  moduleIndex: number;
  outcomes: ModuleOutcome[];
  /** Set once all modules complete and scores are computed. */
  result: AssessmentResult | null;
  startSession: () => void;
  completeModule: (outcome: ModuleOutcome) => void;
  finishSession: (result: AssessmentResult) => void;
  resetSession: () => void;
}

export const useSession = create<SessionState>((set) => ({
  seed: 0,
  moduleIndex: 0,
  outcomes: [],
  result: null,
  startSession: () => set({ seed: randomSeed(), moduleIndex: 0, outcomes: [], result: null }),
  completeModule: (outcome) =>
    set((s) => ({ outcomes: [...s.outcomes, outcome], moduleIndex: s.moduleIndex + 1 })),
  finishSession: (result) => set({ result }),
  resetSession: () => set({ seed: 0, moduleIndex: 0, outcomes: [], result: null }),
}));
