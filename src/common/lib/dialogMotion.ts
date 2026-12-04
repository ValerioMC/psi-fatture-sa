import { coverTransform, isUsableTrigger } from '@/common/lib/dialogGrow'
import { takeRecentTrigger } from '@/common/lib/dialogTrigger'
import { prefersReducedMotion } from '@/common/lib/motionPreference'
import { durationToken } from '@/common/lib/motionTokens'

const EASE_OUT = 'cubic-bezier(0.16, 1, 0.3, 1)'
const EASE_IN = 'cubic-bezier(0.4, 0, 1, 1)'
const CONTENT_APPEARS_AT = 0.35
const CONTENT_LEAVES_BY = 0.4
const PANEL_VANISHES_FROM = 0.7
const TRANSPARENT = 'rgba(0, 0, 0, 0)'

export interface DialogMotion {
  enter: (root: Element, done: () => void) => void
  leave: (root: Element, done: () => void) => void
  cancel: () => void
}

interface DialogParts {
  scrim: HTMLElement
  panel: HTMLElement
}

function partsOf(root: Element): DialogParts | null {
  const scrim = root.querySelector<HTMLElement>('[data-dialog-scrim]')
  const panel = root.querySelector<HTMLElement>('[data-dialog-panel]')
  return scrim !== null && panel !== null ? { scrim, panel } : null
}

function fade(element: HTMLElement, from: number, to: number, duration: number, easing: string): Animation {
  return element.animate([{ opacity: from }, { opacity: to }], { duration, easing, fill: 'both' })
}

function backgroundOf(element: HTMLElement): string | null {
  const colour = getComputedStyle(element).backgroundColor
  return colour === TRANSPARENT ? null : colour
}

function viewportSize(): { width: number; height: number } {
  return { width: window.innerWidth, height: window.innerHeight }
}

function whenAllFinished(animations: readonly Animation[], done: () => void): void {
  void Promise.all(animations.map((animation) => animation.finished)).then(() => done(), () => undefined)
}

/**
 * The dialog's arrival and departure, driven from script so a dialog can grow out of the control
 * that opened it and fold back into it. With no control to grow from, or with reduced motion, it
 * rises in place or only fades.
 */
export function createDialogMotion(): DialogMotion {
  let trigger: HTMLElement | null = null
  let running: Animation[] = []

  function growSource(panelBox: DOMRect): DOMRect | null {
    if (trigger === null || !trigger.isConnected) return null
    const triggerBox = trigger.getBoundingClientRect()
    return isUsableTrigger(triggerBox, panelBox, viewportSize()) ? triggerBox : null
  }

  function growIn(panel: HTMLElement, source: DOMRect, panelBox: DOMRect): Animation[] {
    const duration = durationToken('--duration-glide', 300)
    const surface = getComputedStyle(panel).backgroundColor
    const from = trigger === null ? null : backgroundOf(trigger)
    const body = panel.animate(
      [
        { transform: coverTransform(source, panelBox), backgroundColor: from ?? surface },
        { transform: 'none', backgroundColor: surface },
      ],
      { duration, easing: EASE_OUT, fill: 'backwards' },
    )
    const contents = Array.from(panel.children).map((child) =>
      child.animate([{ opacity: 0 }, { opacity: 0, offset: CONTENT_APPEARS_AT }, { opacity: 1 }], { duration, easing: 'linear', fill: 'backwards' }),
    )
    return [body, ...contents]
  }

  function riseIn(panel: HTMLElement): Animation[] {
    const duration = durationToken('--duration-enter', 240)
    return [panel.animate([{ opacity: 0, transform: 'translateY(8px) scale(0.98)' }, { opacity: 1, transform: 'none' }], { duration, easing: EASE_OUT, fill: 'backwards' })]
  }

  function foldInto(panel: HTMLElement, source: DOMRect, panelBox: DOMRect, duration: number): Animation[] {
    const surface = getComputedStyle(panel).backgroundColor
    const to = trigger === null ? null : backgroundOf(trigger)
    const body = panel.animate(
      [
        { transform: 'none', opacity: 1, backgroundColor: surface },
        { opacity: 1, offset: PANEL_VANISHES_FROM },
        { transform: coverTransform(source, panelBox), opacity: 0, backgroundColor: to ?? surface },
      ],
      { duration, easing: EASE_IN, fill: 'forwards' },
    )
    const contents = Array.from(panel.children).map((child) =>
      child.animate([{ opacity: 1 }, { opacity: 0, offset: CONTENT_LEAVES_BY }, { opacity: 0 }], { duration, easing: 'linear', fill: 'forwards' }),
    )
    return [body, ...contents]
  }

  function sinkAway(panel: HTMLElement): Animation[] {
    const duration = durationToken('--duration-feedback', 120)
    return [panel.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(4px) scale(0.99)' }], { duration, easing: EASE_IN, fill: 'forwards' })]
  }

  function enter(root: Element, done: () => void): void {
    const parts = partsOf(root)
    if (parts === null) return done()
    trigger = takeRecentTrigger()
    running = [fade(parts.scrim, 0, 1, durationToken('--duration-state', 180), 'ease-out')]
    if (prefersReducedMotion()) {
      running.push(fade(parts.panel, 0, 1, durationToken('--duration-feedback', 120), 'ease-out'))
    } else {
      const panelBox = parts.panel.getBoundingClientRect()
      const source = growSource(panelBox)
      running.push(...(source === null ? riseIn(parts.panel) : growIn(parts.panel, source, panelBox)))
    }
    whenAllFinished(running, done)
  }

  function leave(root: Element, done: () => void): void {
    cancel()
    const parts = partsOf(root)
    if (parts === null) return done()
    const duration = durationToken('--duration-state', 180)
    running = [fade(parts.scrim, 1, 0, duration, EASE_IN)]
    if (prefersReducedMotion()) {
      running.push(fade(parts.panel, 1, 0, durationToken('--duration-feedback', 120), EASE_IN))
    } else {
      const panelBox = parts.panel.getBoundingClientRect()
      const source = growSource(panelBox)
      running.push(...(source === null ? sinkAway(parts.panel) : foldInto(parts.panel, source, panelBox, duration)))
    }
    whenAllFinished(running, done)
  }

  function cancel(): void {
    running.forEach((animation) => animation.cancel())
    running = []
  }

  return { enter, leave, cancel }
}
