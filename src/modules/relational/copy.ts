import type { Dict } from '../../i18n';
import type { DimensionId, Statement } from './generate';

/** One rendered piece of a comparison sentence. `rel` is the comparative itself. */
export type Seg =
  | { kind: 'name'; text: string }
  | { kind: 'rel'; text: string }
  | { kind: 'text'; text: string };

const name = (text: string): Seg => ({ kind: 'name', text });
const rel = (text: string): Seg => ({ kind: 'rel', text });
const text = (value: string): Seg => ({ kind: 'text', text: value });

export interface RelationalCopy {
  /** Same index = same person in both languages. */
  names: string[];
  /** Short label for the comparison in play, e.g. "Height" / "키". */
  dimLabel: Record<DimensionId, string>;
  compareLabel: string;
  /** Eyebrow on the always-visible statement panel. */
  panelLabel: string;
  /** Framing under the panel: chain them, ignore anything off-dimension. */
  hint: string;
  /** Renders one statement as styled segments. */
  sentence: (s: Statement) => Seg[];
  /** "Who is the 2nd tallest?" for the queried dimension and rank. */
  question: (dim: DimensionId, rank: number) => string;
  optionsLabel: string;
  /** Eyebrow on the ungraded warm-up. */
  practice: string;
  /** What the warm-up is asking of you, before you answer it. */
  practiceLead: string;
  /** Eyebrow over the assembled chain shown after the warm-up is answered. */
  orderLabel: string;
  /** How the statements produced that chain — the point of the warm-up. */
  practiceWhy: (dim: DimensionId) => string;
  startReal: string;
}

const COMPARATIVES_EN: Record<DimensionId, [string, string]> = {
  height: ['taller', 'shorter'],
  speed: ['faster', 'slower'],
  age: ['older', 'younger'],
};

const SUPERLATIVES_EN: Record<DimensionId, string> = {
  height: 'tallest',
  speed: 'fastest',
  age: 'oldest',
};

function ordinalEn(rank: number): string {
  if (rank === 2) return '2nd';
  if (rank === 3) return '3rd';
  return `${rank}th`;
}

const NAMES_EN = ['Mira', 'Juno', 'Sena', 'Aran', 'Dain', 'Roa'];
const NAMES_KO = ['미라', '준오', '세나', '아란', '다인', '로아'];
/** Topic particle per name — 아란/다인 end in a consonant. */
const TOPIC_KO = ['는', '는', '는', '은', '은', '는'];

const PREDICATES_KO: Record<DimensionId, [string, string]> = {
  height: ['키가 크다', '키가 작다'],
  speed: ['빠르다', '느리다'],
  age: ['나이가 많다', '나이가 적다'],
};

const QUESTION_KO: Record<DimensionId, (ordinal: string) => string> = {
  height: (o) => `${o}로 키가 큰 사람은 누구일까요?`,
  speed: (o) => `${o}로 빠른 사람은 누구일까요?`,
  age: (o) => `${o}로 나이가 많은 사람은 누구일까요?`,
};

/** "…한 줄" — the shape of the chain, in the language of the dimension in play. */
const WHY_KO: Record<DimensionId, string> = {
  height: '키 큰 사람부터 작은 사람까지',
  speed: '빠른 사람부터 느린 사람까지',
  age: '나이 많은 사람부터 적은 사람까지',
};

function ordinalKo(rank: number): string {
  const words = ['', '첫 번째', '두 번째', '세 번째', '네 번째', '다섯 번째'];
  return words[rank] ?? `${rank}번째`;
}

export const RELATIONAL_COPY: Dict<RelationalCopy> = {
  en: {
    names: NAMES_EN,
    dimLabel: { height: 'Height', speed: 'Speed', age: 'Age' },
    compareLabel: 'Compare',
    panelLabel: 'Statements — stay on screen',
    hint: 'Chain them into one order. Only the comparison above counts; ignore any other one.',
    sentence: (s) => {
      const [more, less] = COMPARATIVES_EN[s.dim];
      return [
        name(NAMES_EN[s.a]),
        text(' is '),
        rel(s.more ? more : less),
        text(' than '),
        name(NAMES_EN[s.b]),
        text('.'),
      ];
    },
    question: (dim, rank) => `Who is the ${ordinalEn(rank)} ${SUPERLATIVES_EN[dim]}?`,
    optionsLabel: 'Choose a person',
    practice: 'Practice — not scored',
    practiceLead:
      'A quick warm-up so the format is clear. Read the statements, work out the order, and pick an answer.',
    orderLabel: 'The order the statements add up to',
    practiceWhy: (dim) =>
      `That is the whole module: each statement is one link, and joining them end to end gives a single line from ${SUPERLATIVES_EN[dim]} down. The real trials add people, slip in a statement about a different comparison, and speed starts counting.`,
    startReal: 'Start the real trials',
  },
  ko: {
    names: NAMES_KO,
    dimLabel: { height: '키', speed: '속도', age: '나이' },
    compareLabel: '비교 기준',
    panelLabel: '주어진 문장 — 계속 보여요',
    hint: '문장들을 하나의 순서로 이어 보세요. 위에 적힌 기준만 따지고, 다른 기준은 무시하면 돼요.',
    sentence: (s) => {
      const [more, less] = PREDICATES_KO[s.dim];
      return [
        name(NAMES_KO[s.a]),
        text(`${TOPIC_KO[s.a]} `),
        name(NAMES_KO[s.b]),
        text('보다 '),
        rel(s.more ? more : less),
      ];
    },
    question: (dim, rank) => QUESTION_KO[dim](ordinalKo(rank)),
    optionsLabel: '한 명을 고르세요',
    practice: '연습 — 점수에 안 들어가요',
    practiceLead: '형식만 익히는 연습 문제예요. 문장을 읽고 순서를 따져서 답을 골라 보세요.',
    orderLabel: '문장을 이으면 나오는 순서',
    practiceWhy: (dim) =>
      `이게 이 모듈의 전부예요. 문장 하나가 고리 하나라서, 쭉 이어 붙이면 ${WHY_KO[dim]} 한 줄이 나와요. 실제 문제에는 사람이 늘고, 다른 기준을 말하는 문장이 섞이고, 속도도 점수에 들어가요.`,
    startReal: '본 문제 시작',
  },
};
