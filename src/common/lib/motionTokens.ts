const MILLISECONDS_PER_SECOND = 1000

/** Reads a CSS time such as `300ms` or `0.3s`; returns null for anything else. */
export function parseDurationMs(value: string): number | null {
  const match = /^\s*(\d*\.?\d+)(ms|s)\s*$/.exec(value)
  if (match === null) return null
  const amount = Number.parseFloat(match[1])
  return match[2] === 's' ? amount * MILLISECONDS_PER_SECOND : amount
}

/** A `--duration-*` token from style.css, in milliseconds, so script motion keeps to the same scale as CSS motion. */
export function durationToken(name: string, fallbackMs: number): number {
  const raw = getComputedStyle(document.documentElement).getPropertyValue(name)
  return parseDurationMs(raw) ?? fallbackMs
}
