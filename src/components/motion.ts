import type { CSSProperties } from "react";

/** Position in an entrance sequence; `.reveal` turns it into an animation delay. */
export function stagger(index: number): CSSProperties {
  return { "--i": index } as CSSProperties;
}
