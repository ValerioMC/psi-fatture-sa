import { describe, expect, it } from 'vitest'
import { parseDurationMs } from './motionTokens'

describe('parseDurationMs', () => {
  it('reads milliseconds and seconds', () => {
    expect(parseDurationMs('300ms')).toBe(300)
    expect(parseDurationMs(' 0.3s ')).toBeCloseTo(300)
  })

  it('returns null for what is not a time', () => {
    expect(parseDurationMs('')).toBeNull()
    expect(parseDurationMs('fast')).toBeNull()
  })
})
