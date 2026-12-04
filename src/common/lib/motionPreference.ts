const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)'

export function prefersReducedMotion(): boolean {
  return window.matchMedia(REDUCED_MOTION_QUERY).matches
}

/** Calls the listener each time the system setting flips; returns the function that stops listening. */
export function onReducedMotionChange(listener: (reduced: boolean) => void): () => void {
  const query = window.matchMedia(REDUCED_MOTION_QUERY)
  const forward = (event: MediaQueryListEvent): void => listener(event.matches)
  query.addEventListener('change', forward)
  return () => query.removeEventListener('change', forward)
}
