import { describe, expect, it } from 'vitest'
import { tweenFrame } from './tween'

describe('tweenFrame', () => {
  it('starts at the old value and ends at the new one', () => {
    expect(tweenFrame(100, 300, 0, 300)).toBe(100)
    expect(tweenFrame(100, 300, 300, 300)).toBe(300)
    expect(tweenFrame(100, 300, 900, 300)).toBe(300)
  })

  it('moves most of the way early and never overshoots', () => {
    const halfway = tweenFrame(0, 100, 150, 300)

    expect(halfway).toBeGreaterThan(50)
    expect(halfway).toBeLessThan(100)
  })

  it('counts down as well as up', () => {
    expect(tweenFrame(300, 100, 150, 300)).toBeLessThan(200)
  })

  it('jumps when there is no time to glide', () => {
    expect(tweenFrame(100, 300, 0, 0)).toBe(300)
  })
})
