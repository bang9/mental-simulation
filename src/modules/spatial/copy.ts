import type { Dict } from '../../i18n';
import type { OpId } from './geometry';

export interface OpCopy {
  /** The action itself. */
  name: string;
  /** What the object looks like afterwards — the wording is tied to the matrix. */
  outcome: string;
}

export interface SpatialCopy {
  objectLabel: string;
  markerHint: string;
  memorizeAlt: string;
  applyLead: string;
  stepsLabel: (n: number) => string;
  prompt: string;
  promptNote: string;
  optionAlt: (label: string) => string;
  ops: Record<OpId, OpCopy>;
}

export const SPATIAL_COPY: Dict<SpatialCopy> = {
  en: {
    objectLabel: 'The object',
    markerHint: 'marked cell',
    memorizeAlt: 'A four-cell object with one cell marked in cobalt, turning slowly.',
    applyLead: 'Turn it in your head, in this order.',
    stepsLabel: (n) => (n === 1 ? '1 rotation' : `${n} rotations`),
    prompt: 'Which one is it now?',
    promptNote: 'The instructions stay up. The object does not.',
    optionAlt: (label) => `Option ${label}`,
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
    objectLabel: '대상 물체',
    markerHint: '표시된 칸',
    memorizeAlt: '한 칸이 코발트색으로 표시된 네 칸짜리 물체가 천천히 돌아갑니다.',
    applyLead: '이 순서대로 머릿속에서 돌려 보세요.',
    stepsLabel: (n) => `회전 ${n}번`,
    prompt: '지금은 어떤 모습일까요?',
    promptNote: '지시는 계속 보이지만, 물체는 다시 나오지 않습니다.',
    optionAlt: (label) => `보기 ${label}`,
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
