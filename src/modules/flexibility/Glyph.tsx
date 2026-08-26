import type { GlyphColor, Shape } from './generate';

const TRIANGLE = 'M50 12 L88 80 L12 80 Z';

export function colorClass(color: GlyphColor): string {
  return color === 'red' ? 'text-cube-red' : 'text-cobalt';
}

/**
 * The stimulus itself: one filled shape in one colour. Both dimensions are
 * carried by the same mark so neither is easier to read than the other.
 */
export function Glyph({
  shape,
  color,
  size = 168,
  label,
}: {
  shape: Shape;
  color: GlyphColor;
  size?: number;
  label?: string;
}) {
  return (
    <svg
      viewBox="0 0 100 100"
      width={size}
      height={size}
      className={colorClass(color)}
      role={label ? 'img' : 'presentation'}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {shape === 'circle' ? (
        <circle cx="50" cy="50" r="38" fill="currentColor" />
      ) : (
        <path
          d={TRIANGLE}
          fill="currentColor"
          stroke="currentColor"
          strokeWidth="9"
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
}

/** Colour swatch used in the block 1 rule banner — shape deliberately neutral. */
export function ColorChip({ color }: { color: GlyphColor }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-block h-4 w-4 rounded-[5px] ${
        color === 'red' ? 'bg-cube-red' : 'bg-cobalt'
      }`}
    />
  );
}

/** Shape outline used in the block 2 rule banner — colour deliberately neutral. */
export function ShapeChip({ shape }: { shape: Shape }) {
  return (
    <svg viewBox="0 0 100 100" width={18} height={18} className="text-ink" aria-hidden="true">
      {shape === 'circle' ? (
        <circle cx="50" cy="50" r="34" fill="none" stroke="currentColor" strokeWidth="12" />
      ) : (
        <path
          d={TRIANGLE}
          fill="none"
          stroke="currentColor"
          strokeWidth="12"
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
}
