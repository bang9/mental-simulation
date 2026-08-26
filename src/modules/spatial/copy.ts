import type { Dict } from '../../i18n';
import type { CubeColor, FaceId, OpId } from './geometry';

export interface OpCopy {
  /** Result-first instruction, so the participant never has to decode a bare axis name. */
  name: string;
  /** Conventional direction name, kept as supporting context. */
  outcome: string;
  /** Two face movements that fully disambiguate the quarter-turn. */
  movement: string;
}

export interface ReferenceFaceLabels {
  top: string;
  front: string;
  right: string;
  left: string;
  back: string;
  bottom: string;
}

export interface SpatialCopy {
  /* Shared */
  stepsLead: string;
  stepsLabel: (n: number) => string;
  stillNote: string;
  keyHint: string;
  optionAlt: (label: string) => string;
  referenceFaces: ReferenceFaceLabels;

  /* Coloured cube */
  cubeAlt: (colors: Record<FaceId, string>) => string;
  faceShort: Record<FaceId, string>;
  faceLong: Record<FaceId, string>;
  colorNames: Record<CubeColor, string>;
  unknownAnswer: string;
  specAria: (line: string) => string;
  unspecifiedNote: string;
  cubeQuestion: (face: string) => string;

  /* Polycube */
  objectLabel: string;
  markerHint: string;
  objectAlt: string;
  polyQuestion: string;

  /* Practice */
  practiceEyebrow: string;
  practiceLead: string;
  practiceRight: string;
  practiceWrong: string;
  practiceAnswer: (color: string) => string;
  practiceExplain: string;
  practiceStart: string;

  ops: Record<OpId, OpCopy>;
}

export const SPATIAL_COPY: Dict<SpatialCopy> = {
  en: {
    stepsLead: 'Follow the labelled reference cube, then make the same turn in your head.',
    stepsLabel: (n) => (n === 1 ? '1 turn' : `${n} turns`),
    stillNote: 'Everything above stays on screen. Only the turning happens in your head.',
    keyHint: 'Click an answer, or press 1–4',
    optionAlt: (label) => `Option ${label}`,
    referenceFaces: { top: 'UP', front: 'FR', right: 'RT', left: 'LT', back: 'BK', bottom: 'DN' },

    cubeAlt: (c) =>
      `A cube seen from the front right. Top face ${c.top}, front face ${c.front}, right face ${c.right}. The other three faces are plain.`,
    faceShort: { top: 'Top', front: 'Front', right: 'Right' },
    faceLong: { top: 'top face', front: 'front face', right: 'right face' },
    colorNames: { red: 'red', blue: 'blue', yellow: 'yellow' },
    unknownAnswer: "Can't know",
    specAria: (line) => `Given colors: ${line}`,
    unspecifiedNote: 'The other three faces were never given a color.',
    cubeQuestion: (face) => `What color is the ${face} now?`,

    objectLabel: 'The object',
    markerHint: 'marked cell',
    objectAlt: 'A four-cell object with one cell marked in cobalt.',
    polyQuestion: 'Which one is it after these turns?',

    practiceEyebrow: 'Practice — not scored',
    practiceLead: 'One warm-up so the format is clear. This one does not count.',
    practiceRight: 'Right',
    practiceWrong: 'Not quite',
    practiceAnswer: (color) => `The answer is ${color}.`,
    practiceExplain:
      'Turn it 90° right and the blue front face swings round to the right, red stays on top, and the yellow right face goes round to the back. So the right face is blue. Note what the new front face is: one of the three faces nobody gave a color, so if the question had asked about the front, the answer would be "Can\'t know".',
    practiceStart: 'Start the real trials',

    ops: {
      turnRight: {
        name: 'Bring the left face forward',
        outcome: 'A 90° turn to the right',
        movement: 'LEFT → FRONT · FRONT → RIGHT',
      },
      turnLeft: {
        name: 'Bring the right face forward',
        outcome: 'A 90° turn to the left',
        movement: 'RIGHT → FRONT · FRONT → LEFT',
      },
      rollToward: {
        name: 'Bring the top face forward',
        outcome: 'Roll the cube toward you',
        movement: 'TOP → FRONT · FRONT → BOTTOM',
      },
      rollAway: {
        name: 'Bring the bottom face forward',
        outcome: 'Roll the cube away from you',
        movement: 'BOTTOM → FRONT · FRONT → TOP',
      },
      clockwise: {
        name: 'Move the top face to the right',
        outcome: 'A 90° clockwise spin, viewed from the front',
        movement: 'TOP → RIGHT · RIGHT → BOTTOM',
      },
      counterclockwise: {
        name: 'Move the top face to the left',
        outcome: 'A 90° counterclockwise spin, viewed from the front',
        movement: 'TOP → LEFT · LEFT → BOTTOM',
      },
    },
  },
  ko: {
    stepsLead: '글자가 붙은 예시 큐브를 보고, 문제의 물체도 같은 방향으로 돌리세요.',
    stepsLabel: (n) => `회전 ${n}번`,
    stillNote: '위에 있는 건 계속 보여요. 돌리는 건 머릿속에서만 하면 됩니다.',
    keyHint: '답을 클릭하거나 숫자키 1–4를 누르세요',
    optionAlt: (label) => `보기 ${label}`,
    referenceFaces: { top: '위', front: '앞', right: '오', left: '왼', back: '뒤', bottom: '아래' },

    cubeAlt: (c) =>
      `오른쪽 앞에서 본 큐브. 윗면 ${c.top}, 앞면 ${c.front}, 오른쪽면 ${c.right}. 나머지 세 면은 색이 없습니다.`,
    faceShort: { top: '위', front: '앞', right: '오른쪽' },
    faceLong: { top: '윗면', front: '앞면', right: '오른쪽면' },
    colorNames: { red: '빨강', blue: '파랑', yellow: '노랑' },
    unknownAnswer: '알 수 없음',
    specAria: (line) => `정해진 색: ${line}`,
    unspecifiedNote: '나머지 세 면은 색을 알려준 적이 없어요.',
    cubeQuestion: (face) => `이제 ${face}은 무슨 색일까요?`,

    objectLabel: '대상 물체',
    markerHint: '표시된 칸',
    objectAlt: '한 칸이 코발트색으로 표시된 네 칸짜리 물체.',
    polyQuestion: '이 회전을 다 거치면 어떤 모습일까요?',

    practiceEyebrow: '연습 — 점수에 안 들어가요',
    practiceLead: '형식만 익히는 연습 문제예요. 점수에는 반영되지 않습니다.',
    practiceRight: '맞았어요',
    practiceWrong: '아쉬워요',
    practiceAnswer: (color) => `정답은 ${color}입니다.`,
    practiceExplain:
      '오른쪽으로 90° 돌리면 앞에 있던 파랑이 오른쪽으로 오고, 위의 빨강은 그대로 위에 남고, 오른쪽에 있던 노랑은 뒤로 넘어가요. 그래서 오른쪽면은 파랑입니다. 새로 앞에 온 면도 같이 보세요. 색을 알려준 적 없는 면이라, 앞면을 물었다면 답은 ‘알 수 없음’이었을 거예요.',
    practiceStart: '본 문제 시작',

    ops: {
      turnRight: {
        name: '왼쪽면을 앞으로 가져오기',
        outcome: '큐브를 오른쪽으로 90° 돌립니다',
        movement: '왼쪽 → 앞 · 앞 → 오른쪽',
      },
      turnLeft: {
        name: '오른쪽면을 앞으로 가져오기',
        outcome: '큐브를 왼쪽으로 90° 돌립니다',
        movement: '오른쪽 → 앞 · 앞 → 왼쪽',
      },
      rollToward: {
        name: '윗면을 앞으로 가져오기',
        outcome: '큐브를 내 쪽으로 굴립니다',
        movement: '위 → 앞 · 앞 → 아래',
      },
      rollAway: {
        name: '아랫면을 앞으로 가져오기',
        outcome: '큐브를 반대쪽으로 굴립니다',
        movement: '아래 → 앞 · 앞 → 위',
      },
      clockwise: {
        name: '윗면을 오른쪽으로 보내기',
        outcome: '정면을 보고 시계 방향으로 90° 돌립니다',
        movement: '위 → 오른쪽 · 오른쪽 → 아래',
      },
      counterclockwise: {
        name: '윗면을 왼쪽으로 보내기',
        outcome: '정면을 보고 반시계 방향으로 90° 돌립니다',
        movement: '위 → 왼쪽 · 왼쪽 → 아래',
      },
    },
  },
};
