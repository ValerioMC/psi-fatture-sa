import { describe, expect, it } from 'vitest'
import { coverTransform, isUsableTrigger } from './dialogGrow'

const panel = { left: 300, top: 100, width: 400, height: 300 }
const viewport = { width: 1200, height: 800 }

describe('coverTransform', () => {
  it('moves the panel centre to the trigger centre and scales it to the trigger size', () => {
    const trigger = { left: 100, top: 500, width: 80, height: 30 }

    expect(coverTransform(trigger, panel)).toBe('translate(-360px, 265px) scale(0.2, 0.1)')
  })

  it('is the identity when the trigger already has the panel rectangle', () => {
    expect(coverTransform(panel, panel)).toBe('translate(0px, 0px) scale(1, 1)')
  })
})

describe('isUsableTrigger', () => {
  it('accepts a visible control inside the window', () => {
    expect(isUsableTrigger({ left: 100, top: 500, width: 80, height: 30 }, panel, viewport)).toBe(true)
  })

  it('refuses a collapsed control', () => {
    expect(isUsableTrigger({ left: 100, top: 500, width: 0, height: 0 }, panel, viewport)).toBe(false)
  })

  it('refuses a control scrolled out of the window', () => {
    expect(isUsableTrigger({ left: 100, top: 1500, width: 80, height: 30 }, panel, viewport)).toBe(false)
  })
})
