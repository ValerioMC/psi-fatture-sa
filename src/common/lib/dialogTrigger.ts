const TRIGGER_SELECTOR = 'button, a[href], [role="button"], tr[data-row]'
const ACTIVATION_KEYS = new Set(['Enter', ' '])
const MAX_AGE_MS = 1500

interface RememberedTrigger {
  element: HTMLElement
  at: number
}

let remembered: RememberedTrigger | null = null

function triggerOf(event: Event): HTMLElement | null {
  return event.target instanceof Element ? event.target.closest<HTMLElement>(TRIGGER_SELECTOR) : null
}

function remember(event: Event): void {
  const element = triggerOf(event)
  if (element !== null) remembered = { element, at: performance.now() }
}

function rememberOnActivationKey(event: KeyboardEvent): void {
  if (ACTIVATION_KEYS.has(event.key)) remember(event)
}

/**
 * Notes the control the person pressed last. WebKit does not focus a button on click, so
 * `document.activeElement` cannot say what opened a dialog.
 */
export function trackDialogTriggers(target: Document): void {
  target.addEventListener('pointerdown', remember, true)
  target.addEventListener('keydown', rememberOnActivationKey, true)
}

/** The control pressed a moment ago, if it is still on the page; a dialog that opens on its own gets null. */
export function takeRecentTrigger(): HTMLElement | null {
  const candidate = remembered
  remembered = null
  if (candidate === null || !candidate.element.isConnected) return null
  return performance.now() - candidate.at <= MAX_AGE_MS ? candidate.element : null
}
