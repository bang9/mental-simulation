import type { Dict } from '../i18n';
import type { ProfileTypeId, ScoreAxisId } from './types';

export interface AxisMeta {
  label: string;
  /** One line: what this axis measures. */
  gist: string;
  /** Shown on the module intro screen: what the person will do. */
  task: string;
}

export const AXIS_META: Dict<Record<ScoreAxisId, AxisMeta>> = {
  en: {
    workspace: {
      label: 'Workspace Capacity',
      gist: 'How many things you can hold and edit in your head at once.',
      task: 'Memorize a set of shapes, apply written changes to them mentally, then pick the final arrangement.',
    },
    spatial: {
      label: 'Spatial Simulation',
      gist: 'How precisely you rotate and track a 3D object in your mind.',
      task: 'Study a 3D object, watch it disappear, apply the rotations described, then pick how it now looks.',
    },
    sequential: {
      label: 'Sequential Updating',
      gist: 'How reliably you carry state through step-by-step changes.',
      task: 'Track a few values while update rules land one at a time, then report the final state.',
    },
    temporal: {
      label: 'Temporal Simulation',
      gist: 'How well you replay events and dependencies on a timeline.',
      task: 'Read how tasks start, finish, and depend on each other, then answer what is running at a given moment.',
    },
    relational: {
      label: 'Relational Reasoning',
      gist: 'How well you juggle a network of relations without mixing them up.',
      task: 'Memorize a set of relations between people, then answer a question that requires combining them.',
    },
    flexibility: {
      label: 'Cognitive Flexibility',
      gist: 'How quickly you drop an old rule and act on a new one.',
      task: 'Respond fast under one rule — then the rule changes mid-run. Keep up.',
    },
    efficiency: {
      label: 'Processing Efficiency',
      gist: 'How fast your correct answers come, across everything.',
      task: '',
    },
  },
  ko: {
    workspace: {
      label: '작업공간 용량',
      gist: '머릿속에 동시에 몇 개를 올려놓고 수정할 수 있는지.',
      task: '도형 배치를 외운 뒤, 화면이 가려진 상태에서 지시대로 머릿속에서 바꾸고 최종 배치를 고릅니다.',
    },
    spatial: {
      label: '공간 시뮬레이션',
      gist: '3D 물체를 머릿속에서 얼마나 정확하게 회전·추적하는지.',
      task: '3D 물체를 관찰하고, 사라진 뒤 지시된 회전을 머릿속으로 적용해 최종 모습을 고릅니다.',
    },
    sequential: {
      label: '순차 업데이트',
      gist: '단계별 변화를 거치며 상태를 얼마나 정확히 유지하는지.',
      task: '몇 개의 값을 기억한 채, 하나씩 나타나는 갱신 규칙을 적용하고 최종 상태를 답합니다.',
    },
    temporal: {
      label: '시간 시뮬레이션',
      gist: '시간축 위의 사건과 의존 관계를 얼마나 잘 재생하는지.',
      task: '작업들의 시작·종료·의존 관계를 읽고, 특정 시점에 무엇이 실행 중인지 답합니다.',
    },
    relational: {
      label: '관계 추론',
      gist: '여러 관계를 섞지 않고 동시에 다루는 능력.',
      task: '사람들 사이의 관계를 외운 뒤, 관계를 조합해야 풀리는 질문에 답합니다.',
    },
    flexibility: {
      label: '인지 유연성',
      gist: '기존 규칙을 버리고 새 규칙으로 얼마나 빨리 갈아타는지.',
      task: '규칙에 따라 빠르게 반응하다가, 중간에 규칙이 바뀝니다. 따라가세요.',
    },
    efficiency: {
      label: '처리 효율',
      gist: '전 영역에서 정답이 얼마나 빠르게 나오는지.',
      task: '',
    },
  },
};

export interface ProfileMeta {
  name: string;
  /** One-line identity. */
  tagline: string;
  /** 2–3 sentence description for the result card. */
  description: string;
}

export const PROFILE_META: Dict<Record<ProfileTypeId, ProfileMeta>> = {
  en: {
    simulator: {
      name: 'The Simulator',
      tagline: 'Runs the machine in their head.',
      description:
        'You hold complex internal state and play changes forward without losing track. Multi-step logic, async flows, and “what happens after five more steps” are home turf.',
    },
    navigator: {
      name: 'The Navigator',
      tagline: 'Never loses the map.',
      description:
        'Space, direction, and viewpoint are your strongest material. You rotate objects, switch perspectives, and track positions with unusual precision.',
    },
    architect: {
      name: 'The Architect',
      tagline: 'Sees the structure behind the pieces.',
      description:
        'You excel at holding a web of relations and reasoning across it. Rather than single changes, you model how everything connects.',
    },
    transformer: {
      name: 'The Transformer',
      tagline: 'Swaps models mid-flight.',
      description:
        'When the rules change, you change with them — fast. You rebuild your mental model on the fly with little switching cost.',
    },
    orchestrator: {
      name: 'The Orchestrator',
      tagline: 'Keeps every timeline in tune.',
      description:
        'You replay events in time with precision — what runs, what waits, what unblocks what. Schedules and dependencies stay sharp in your head.',
    },
    allrounder: {
      name: 'The All-Rounder',
      tagline: 'Strong across the board.',
      description:
        'No single axis dominates — your profile is balanced. You can lean on whichever kind of internal model a problem calls for.',
    },
    apprentice: {
      name: 'The Apprentice',
      tagline: 'Even profile, early days.',
      description:
        'Your six axes landed close together, but all in the lower range. No axis is carrying you yet, so there is no obvious strength to lean on. A rested retry, or more reps with this kind of task, would tell you more.',
    },
  },
  ko: {
    simulator: {
      name: 'The Simulator',
      tagline: '머릿속에서 기계를 돌리는 사람.',
      description:
        '복잡한 내부 상태를 유지하면서 변화를 끝까지 재생합니다. 여러 단계의 로직, 비동기 흐름, “다섯 단계 뒤 상태”가 익숙한 영역입니다.',
    },
    navigator: {
      name: 'The Navigator',
      tagline: '지도를 잃지 않는 사람.',
      description:
        '공간·방향·시점이 가장 강한 재료입니다. 물체를 회전시키고 시점을 바꾸고 위치를 추적하는 정확도가 특히 높습니다.',
    },
    architect: {
      name: 'The Architect',
      tagline: '조각 뒤의 구조를 보는 사람.',
      description:
        '여러 관계로 이뤄진 그물을 통째로 들고 추론하는 데 강합니다. 개별 변화보다 전체가 어떻게 연결되는지를 모델링합니다.',
    },
    transformer: {
      name: 'The Transformer',
      tagline: '달리는 중에 모델을 갈아끼우는 사람.',
      description:
        '규칙이 바뀌면 함께 바뀝니다 — 빠르게요. 전환 비용을 거의 치르지 않고 멘탈 모델을 즉석에서 다시 만듭니다.',
    },
    orchestrator: {
      name: 'The Orchestrator',
      tagline: '모든 타임라인을 조율하는 사람.',
      description:
        '무엇이 실행 중이고, 무엇이 기다리고, 무엇이 무엇을 풀어주는지 — 시간 위의 사건을 정확하게 재생합니다.',
    },
    allrounder: {
      name: 'The All-Rounder',
      tagline: '전 영역이 고르게 강한 사람.',
      description:
        '특정 축이 두드러지기보다 프로필이 균형 잡혀 있습니다. 문제가 요구하는 어떤 종류의 내부 모델이든 꺼내 쓸 수 있습니다.',
    },
    apprentice: {
      name: 'The Apprentice',
      tagline: '고르긴 한데, 아직 낮은 편.',
      description:
        '여섯 축이 서로 비슷하게 나왔지만 전반적으로 낮은 구간입니다. 아직 기대고 갈 만한 강점이 잡히지 않았어요. 컨디션 좋을 때 다시 해보거나 이런 유형을 몇 번 더 풀어보면 더 정확한 그림이 나옵니다.',
    },
  },
};
