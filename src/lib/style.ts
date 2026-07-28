import type { CSSProperties } from 'react';

/** Type-safe-enough escape hatch for setting CSS custom properties inline. */
export function cssVars(vars: Record<string, string>): CSSProperties {
  return vars as CSSProperties;
}
