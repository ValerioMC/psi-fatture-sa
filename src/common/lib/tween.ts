function easeOutCubic(progress: number): number {
  return 1 - (1 - progress) ** 3
}

/** The value `elapsed` milliseconds into a glide from `from` to `to`, fast at first and settling. */
export function tweenFrame(from: number, to: number, elapsed: number, duration: number): number {
  if (duration <= 0 || elapsed >= duration) return to
  return from + (to - from) * easeOutCubic(Math.max(0, elapsed) / duration)
}
