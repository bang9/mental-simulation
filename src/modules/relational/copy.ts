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
  memorizeHint: string;
  /** Renders one statement as styled segments. */
  sentence: (s: Statement) => Seg[];
  /** "Who is the 2nd tallest?" for the queried dimension and rank. */
  question: (dim: DimensionId, rank: number) => string;
  answerHint: string;
  optionsLabel: string;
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

function ordinalKo(rank: number): string {
  const words = ['', '첫 번째', '두 번째', '세 번째', '네 번째', '다섯 번째'];
  return words[rank] ?? `${rank}번째`;
}

export const RELATIONAL_COPY: Dict<RelationalCopy> = {
  en: {
    names: NAMES_EN,
    dimLabel: { height: 'Height', speed: 'Speed', age: 'Age' },
    compareLabel: 'Compare',
    memorizeHint: 'Link the statements into a single order. Only the comparison above counts.',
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
    answerHint: 'The statements are gone. Answer from the order you built.',
    optionsLabel: 'Choose a person',
  },
  ko: {
    names: NAMES_KO,
    dimLabel: { height: '키', speed: '속도', age: '나이' },
    compareLabel: '비교 기준',
    memorizeHint: '문장들을 하나의 순서로 이어 붙이세요. 위에 적힌 기준만 따집니다.',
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
    answerHint: '문장은 사라졌어요. 머릿속에 만든 순서로 답하세요.',
    optionsLabel: '한 명을 고르세요',
  },
};
