import { useEffect, useState } from 'react';

export function prefersReducedMotion(): boolean {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * False on the first paint, then true — so CSS transitions have a frame to start from.
 * Returns true immediately when the viewer asked for reduced motion, so nothing animates.
 */
export function useReveal(): boolean {
  const [revealed, setRevealed] = useState(prefersReducedMotion);

  useEffect(() => {
    if (revealed) return;
    // Two frames: the "from" state must be painted before the "to" state lands.
    let inner = 0;
    const outer = requestAnimationFrame(() => {
      inner = requestAnimationFrame(() => setRevealed(true));
    });
    return () => {
      cancelAnimationFrame(outer);
      cancelAnimationFrame(inner);
    };
  }, [revealed]);

  return revealed;
}
