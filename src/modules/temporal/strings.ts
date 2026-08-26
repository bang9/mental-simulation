import type { Dict } from '../../i18n';

export interface TemporalStrings {
  /** Eyebrow above the schedule the person has to memorize. */
  spec: string;
  /** One-line reminder of the half-open interval convention. */
  rule: string;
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
    spec: 'Schedule',
    rule: 'A task stops running the moment it finishes.',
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
  },
  ko: {
    spec: '작업 일정',
    rule: '작업은 끝나는 순간 실행이 멈춰요.',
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
  },
};
