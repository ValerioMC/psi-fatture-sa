import { afterEach, describe, expect, it, vi } from 'vitest'
import { onReducedMotionChange, prefersReducedMotion } from './motionPreference'

function stubMatchMedia(matches: boolean): { flip: (next: boolean) => void; listeners: Set<(event: MediaQueryListEvent) => void> } {
  const listeners = new Set<(event: MediaQueryListEvent) => void>()
  const query = {
    matches,
    addEventListener: (_type: string, listener: (event: MediaQueryListEvent) => void) => listeners.add(listener),
    removeEventListener: (_type: string, listener: (event: MediaQueryListEvent) => void) => listeners.delete(listener),
  }
  vi.stubGlobal('window', { matchMedia: vi.fn(() => query) })
  const flip = (next: boolean): void => {
    query.matches = next
    listeners.forEach((listener) => listener({ matches: next } as MediaQueryListEvent))
  }
  return { flip, listeners }
}

describe('motion preference', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('reports the system setting', () => {
    stubMatchMedia(true)
    expect(prefersReducedMotion()).toBe(true)
    stubMatchMedia(false)
    expect(prefersReducedMotion()).toBe(false)
  })

  it('tells the listener when the setting flips, until it is stopped', () => {
    const { flip, listeners } = stubMatchMedia(false)
    const heard: boolean[] = []
    const stop = onReducedMotionChange((reduced) => heard.push(reduced))

    flip(true)
    flip(false)
    stop()
    flip(true)

    expect(heard).toEqual([true, false])
    expect(listeners.size).toBe(0)
  })
})
