import type { Dict } from '../../i18n';
import type { CubeColor, FaceId, OpId } from './geometry';

export interface OpCopy {
  /** The action itself. */
  name: string;
  /**
   * What the object looks like afterwards. The wording is tied to the matrix
   * and states an outcome on purpose — bare direction words ("roll it
   * forward") are ambiguous about which way the object actually goes.
   */
  outcome: string;
}

export interface SpatialCopy {
  /* Shared */
  stepsLead: string;
  stepsLabel: (n: number) => string;
  stillNote: string;
  optionAlt: (label: string) => string;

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
    stepsLead: 'Turn it in your head, in this order.',
    stepsLabel: (n) => (n === 1 ? '1 turn' : `${n} turns`),
    stillNote: 'Everything above stays on screen. Only the turning happens in your head.',
    optionAlt: (label) => `Option ${label}`,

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
        name: 'Turn it 90° right',
        outcome: 'its left side now faces you',
      },
      turnLeft: {
        name: 'Turn it 90° left',
        outcome: 'its right side now faces you',
      },
      rollToward: {
        name: 'Roll it toward you',
        outcome: 'its top face now faces you',
      },
      rollAway: {
        name: 'Roll it away from you',
        outcome: 'its bottom face now faces you',
      },
      clockwise: {
        name: 'Spin it clockwise',
        outcome: 'seen from the front, the top edge sweeps right',
      },
      counterclockwise: {
        name: 'Spin it counterclockwise',
        outcome: 'seen from the front, the top edge sweeps left',
      },
    },
  },
  ko: {
    stepsLead: '이 순서대로 머릿속에서 돌려 보세요.',
    stepsLabel: (n) => `회전 ${n}번`,
    stillNote: '위에 있는 건 계속 보여요. 돌리는 건 머릿속에서만 하면 됩니다.',
    optionAlt: (label) => `보기 ${label}`,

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
        name: '오른쪽으로 90° 돌리기',
        outcome: '왼쪽면이 정면으로 옵니다',
      },
      turnLeft: {
        name: '왼쪽으로 90° 돌리기',
        outcome: '오른쪽면이 정면으로 옵니다',
      },
      rollToward: {
        name: '내 쪽으로 굴리기',
        outcome: '윗면이 정면으로 옵니다',
      },
      rollAway: {
        name: '반대쪽으로 굴리기',
        outcome: '아랫면이 정면으로 옵니다',
      },
      clockwise: {
        name: '시계 방향으로 돌리기',
        outcome: '정면에서 보면 윗면이 오른쪽으로 넘어갑니다',
      },
      counterclockwise: {
        name: '반시계 방향으로 돌리기',
        outcome: '정면에서 보면 윗면이 왼쪽으로 넘어갑니다',
      },
    },
  },
};
