import { describe, expect, it } from 'vitest'
import { priceBounds, priceListFigures, priceShare, vatLabel, type PricedService } from './priceList'

const services: PricedService[] = [
  { default_price: 70, is_active: true },
  { default_price: 120, is_active: true },
  { default_price: 500, is_active: false },
]

describe('priceBounds', () => {
  it('ignores archived services', () => {
    expect(priceBounds(services)).toEqual({ min: 70, max: 120 })
  })

  it('is zero when nothing is offered', () => {
    expect(priceBounds([{ default_price: 90, is_active: false }])).toEqual({ min: 0, max: 0 })
  })
})

describe('priceShare', () => {
  it('keeps the cheapest tariff visible and fills the bar for the dearest', () => {
    expect(priceShare(70, { min: 70, max: 120 })).toBe(18)
    expect(priceShare(120, { min: 70, max: 120 })).toBe(100)
  })

  it('fills the bar when every tariff is the same', () => {
    expect(priceShare(90, { min: 90, max: 90 })).toBe(100)
  })
})

describe('priceListFigures', () => {
  it('sums up the services still offered and counts the archived ones apart', () => {
    const [active, average, range, archived] = priceListFigures(services)
    expect(active.value).toBe('2')
    expect(average.value).toContain('95,00')
    expect(range.value).toBe('70 – 120 €')
    expect(archived.value).toBe('1')
  })
})

describe('vatLabel', () => {
  it('names the rate, or says the service is exempt', () => {
    expect(vatLabel(22)).toBe('IVA 22%')
    expect(vatLabel(0)).toBe('Esente IVA')
  })
})
