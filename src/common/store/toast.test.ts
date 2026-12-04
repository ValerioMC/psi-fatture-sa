import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { errorMessage, toastDuration, TOAST_ACTION_BONUS_MS, TOAST_DURATION_MS, useToastStore } from './toast'

describe('toast', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    setActivePinia(createPinia())
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('stays on screen while held and leaves once released for its full time', () => {
    const store = useToastStore()
    const id = store.notify('Fattura segnata come pagata.')

    store.hold(id)
    vi.advanceTimersByTime(TOAST_DURATION_MS.success * 3)
    expect(store.toasts).toHaveLength(1)

    store.release(id)
    vi.advanceTimersByTime(TOAST_DURATION_MS.success - 1)
    expect(store.toasts).toHaveLength(1)
    vi.advanceTimersByTime(1)
    expect(store.toasts).toHaveLength(0)
  })

  it('keeps errors longer than successes and extends for an action', () => {
    expect(TOAST_DURATION_MS.error).toBeGreaterThan(TOAST_DURATION_MS.success)
    expect(toastDuration('success', true)).toBe(TOAST_DURATION_MS.success + TOAST_ACTION_BONUS_MS)
  })

  it('translates database errors into sentences', () => {
    expect(errorMessage('error returned from database: FOREIGN KEY constraint failed')).toMatch(/collegato a fatture/)
    expect(errorMessage(new Error('Disco pieno'))).toBe('Disco pieno')
    expect(errorMessage(undefined)).toMatch(/imprevisto/)
  })
})
