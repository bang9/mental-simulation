import { useT } from '../../i18n';
import type { Dict } from '../../i18n';
import { SLOT_LETTERS } from './generate';
import type { Color, Row, Shape, Token } from './generate';

const T: Dict<{
  shapes: Record<Shape, string>;
  colors: Record<Color, string>;
  slot: (letter: string, desc: string) => string;
  emptySlot: (letter: string) => string;
}> = {
  en: {
    shapes: { triangle: 'triangle', circle: 'circle', square: 'square', diamond: 'diamond' },
    colors: { red: 'red', yellow: 'yellow', cobalt: 'blue', ink: 'ink' },
    slot: (letter, desc) => `Slot ${letter}: ${desc}`,
    emptySlot: (letter) => `Slot ${letter}, hidden`,
  },
  ko: {
    shapes: { triangle: '삼각형', circle: '원', square: '사각형', diamond: '마름모' },
    colors: { red: '빨강', yellow: '노랑', cobalt: '파랑', ink: '잉크' },
    slot: (letter, desc) => `${letter}칸: ${desc}`,
    emptySlot: (letter) => `${letter}칸, 가려짐`,
  },
};

const COLOR_CLASS: Record<Color, string> = {
  red: 'text-cube-red',
  // Colour is a load-bearing task attribute here, so the yellow has to clear 3:1 on
  // the paper slot — the brand #EAAB00 only manages 1.9:1.
  yellow: 'text-cube-yellow-strong',
  cobalt: 'text-cobalt',
  ink: 'text-ink',
};

/** Crisp inline SVG token. Round joins keep the corners from looking brittle. */
export function TokenGlyph({ token, size }: { token: Token; size: number }) {
  const common = {
    fill: 'currentColor',
    stroke: 'currentColor',
    strokeWidth: 4,
    strokeLinejoin: 'round' as const,
  };
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      aria-hidden="true"
      className={COLOR_CLASS[token.color]}
    >
      {token.shape === 'circle' && <circle cx="24" cy="24" r="15" {...common} />}
      {token.shape === 'square' && (
        <rect x="9" y="9" width="30" height="30" rx="3" {...common} />
      )}
      {token.shape === 'triangle' && <polygon points="24,8 41,37.5 7,37.5" {...common} />}
      {token.shape === 'diamond' && <polygon points="24,7 41,24 24,41 7,24" {...common} />}
    </svg>
  );
}

type RowSize = 'lg' | 'sm';

const SIZES: Record<RowSize, { cell: number; glyph: number; gap: string; letter: string }> = {
  lg: { cell: 72, glyph: 46, gap: 'gap-3 sm:gap-4', letter: 'text-xs' },
  sm: { cell: 42, glyph: 28, gap: 'gap-1.5 sm:gap-2', letter: 'text-[10px]' },
};

/** The row of labelled slots. `size="sm"` is the version used inside option cards. */
export function TokenRowView({ row, size = 'lg' }: { row: Row; size?: RowSize }) {
  const t = useT(T);
  const s = SIZES[size];
  return (
    <div className={`flex items-end justify-center ${s.gap}`}>
      {row.map((token, i) => (
        <div key={i} className="flex flex-col items-center gap-1.5">
          <div
            role="img"
            aria-label={t.slot(
              SLOT_LETTERS[i],
              `${t.colors[token.color]} ${t.shapes[token.shape]}`,
            )}
            className="grid shrink-0 place-items-center rounded-xl border border-line bg-paper"
            style={{ width: s.cell, height: s.cell }}
          >
            <TokenGlyph token={token} size={s.glyph} />
          </div>
          <span aria-hidden="true" className={`font-mono ${s.letter} text-muted`}>
            {SLOT_LETTERS[i]}
          </span>
        </div>
      ))}
    </div>
  );
}

/**
 * Empty slots shown under the veil, so the row keeps its place on screen.
 * Must use the same SIZES entry as the memorized row or the slots visibly shrink
 * and shift the moment the veil drops.
 */
export function GhostRowView({ slots, size = 'lg' }: { slots: number; size?: RowSize }) {
  const t = useT(T);
  const s = SIZES[size];
  return (
    <div className={`flex items-end justify-center ${s.gap}`}>
      {Array.from({ length: slots }, (_, i) => (
        <div key={i} className="flex flex-col items-center gap-1.5">
          <div
            role="img"
            aria-label={t.emptySlot(SLOT_LETTERS[i])}
            className="grid shrink-0 place-items-center rounded-xl border border-dashed border-line"
            style={{ width: s.cell, height: s.cell }}
          >
            <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-line" />
          </div>
          <span aria-hidden="true" className={`font-mono ${s.letter} text-muted`}>
            {SLOT_LETTERS[i]}
          </span>
        </div>
      ))}
    </div>
  );
}
