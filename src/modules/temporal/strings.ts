import type { Dict } from '../../i18n';

export interface TemporalStrings {
  /** Eyebrow above the schedule, which stays on screen for the whole trial. */
  spec: string;
  /** One-line reminder of the half-open interval convention. */
  rule: string;
  /** Framing under the question: run it forward, don't hunt for it in the spec. */
  hint: string;
  question: string;
  qRunning: (k: number) => string;
  qFinish: string;
  nothing: string;
  names: (names: string[]) => string;
  time: (t: number) => string;
  lineAt: (name: string, t: number, dur: number) => string;
  lineAfterOne: (name: string, dep: string, dur: number) => string;
  lineAfterTwo: (name: string, first: string, second: string, dur: number) => string;
  trueSchedule: string;
  revealRunning: (k: number, names: string[]) => string;
  revealFinish: (t: number) => string;
  /** Eyebrow on the ungraded warm-up. */
  practice: string;
  /** What the warm-up is asking of you, before you answer it. */
  practiceLead: string;
  /** How the timeline produced the answer — the point of the warm-up. */
  practiceWhy: (k: number) => string;
  startReal: string;
}

const enNames = (names: string[]): string => {
  if (names.length === 0) return '';
  if (names.length === 1) return names[0];
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
};

const koNames = (names: string[]): string => {
  if (names.length === 0) return '';
  if (names.length === 2) return `${names[0]}와 ${names[1]}`;
  return names.join(', ');
};

export const TEMPORAL_T: Dict<TemporalStrings> = {
  en: {
    spec: 'Schedule — stays on screen',
    rule: 'A task stops running the moment it finishes.',
    hint: 'Run the schedule forward in your head. Speed counts.',
    question: 'Question',
    qRunning: (k) => `What is running at t=${k}?`,
    qFinish: 'At what time does the last task finish?',
    nothing: 'Nothing is running',
    names: enNames,
    time: (t) => `t = ${t}`,
    lineAt: (name, t, dur) => `${name} starts at t=${t} and runs for ${dur} steps`,
    lineAfterOne: (name, dep, dur) =>
      `${name} starts when ${dep} finishes and runs for ${dur} steps`,
    lineAfterTwo: (name, first, second, dur) =>
      `${name} starts when both ${first} and ${second} have finished and runs for ${dur} steps`,
    trueSchedule: 'Actual timeline',
    revealRunning: (k, names) =>
      names.length === 0
        ? `Nothing is running at t=${k}`
        : `Running at t=${k}: ${enNames(names)}`,
    revealFinish: (t) => `The last task finishes at t=${t}`,
    practice: 'Practice — not scored',
    practiceLead:
      'A quick warm-up so the format is clear. Read the schedule, work out what is running, and pick an answer.',
    practiceWhy: (k) =>
      `That is the whole module. Read down the t=${k} line: whichever bars it crosses are the tasks running then. The real trials add dependencies, and speed starts counting.`,
    startReal: 'Start the real trials',
  },
  ko: {
    spec: '작업 일정 — 계속 보여요',
    rule: '작업은 끝나는 순간 실행이 멈춰요.',
    hint: '머릿속으로 일정을 앞으로 돌려 보세요. 속도도 점수에 들어가요.',
    question: '질문',
    qRunning: (k) => `t=${k}에 실행 중인 작업은?`,
    qFinish: '마지막 작업이 끝나는 시각은?',
    nothing: '아무것도 실행 중이 아님',
    names: koNames,
    time: (t) => `t = ${t}`,
    lineAt: (name, t, dur) => `${name}는 t=${t}에 시작해 ${dur}스텝 동안 실행`,
    lineAfterOne: (name, dep, dur) => `${name}는 ${dep}가 끝나면 시작해 ${dur}스텝 동안 실행`,
    lineAfterTwo: (name, first, second, dur) =>
      `${name}는 ${first}와 ${second}가 모두 끝나면 시작해 ${dur}스텝 동안 실행`,
    trueSchedule: '실제 타임라인',
    revealRunning: (k, names) =>
      names.length === 0
        ? `t=${k}에는 아무것도 실행 중이 아니에요`
        : `t=${k} 실행 중: ${koNames(names)}`,
    revealFinish: (t) => `마지막 작업은 t=${t}에 끝나요`,
    practice: '연습 — 점수에 안 들어가요',
    practiceLead:
      '형식만 익히는 연습 문제예요. 일정을 읽고, 뭐가 실행 중인지 따져서 답을 골라 보세요.',
    practiceWhy: (k) =>
      `이게 이 모듈의 전부예요. t=${k} 선을 따라 아래로 훑어서, 그 선이 지나는 막대가 그 순간 실행 중인 작업이에요. 실제 문제에는 의존 관계가 붙고, 속도도 점수에 들어가요.`,
    startReal: '본 문제 시작',
  },
};
