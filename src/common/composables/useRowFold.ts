import { prefersReducedMotion } from '@/common/lib/motionPreference'
import { durationToken } from '@/common/lib/motionTokens'

const EASE_OUT = 'cubic-bezier(0.16, 1, 0.3, 1)'

type LeaveHook = (element: Element, done: () => void) => void

function rowsAround(row: Element): HTMLElement[] {
  const rows = row.parentElement?.children ?? []
  return Array.from(rows).filter((sibling): sibling is HTMLElement => sibling instanceof HTMLElement)
}

function topsOf(rows: readonly HTMLElement[]): Map<HTMLElement, number> {
  return new Map(rows.map((row) => [row, row.getBoundingClientRect().top]))
}

function glideToNewPlace(before: ReadonlyMap<HTMLElement, number>, duration: number): void {
  before.forEach((oldTop, row) => {
    if (!row.isConnected) return
    const shift = oldTop - row.getBoundingClientRect().top
    if (shift !== 0) row.animate([{ transform: `translateY(${shift}px)` }, { transform: 'none' }], { duration, easing: EASE_OUT })
  })
}

/**
 * The leave hook of a table body's rows: a row that `foldsAway` fades out, and once the rows
 * leaving together are gone the ones below glide up into the gap. Any other row, and every row
 * under reduced motion, goes at once.
 */
export function useRowFold(foldsAway: (row: HTMLElement) => boolean): LeaveHook {
  let before: Map<HTMLElement, number> | null = null
  let leaving = 0

  function leave(element: Element, done: () => void): void {
    if (!(element instanceof HTMLElement) || !foldsAway(element) || prefersReducedMotion()) return done()
    before ??= topsOf(rowsAround(element))
    leaving += 1
    const fade = element.animate([{ opacity: 1 }, { opacity: 0 }], { duration: durationToken('--duration-state', 180), easing: 'ease-out', fill: 'forwards' })
    void fade.finished.then(() => {
      done()
      leaving -= 1
      if (leaving > 0 || before === null) return
      glideToNewPlace(before, durationToken('--duration-state', 180))
      before = null
    })
  }

  return leave
}
