import { describe, expect, it } from 'vitest'
import { enpapIncludesBollo, enpapLabel, estimateForfettarioTax, lineNetAmount, toLineInput } from './tax'

const FORFETTARIO = { tax_regime: 'forfettario' }
const ORDINARIO = { tax_regime: 'ordinario' }

describe('invoice line helpers', () => {
  it('puts the bollo in the ENPAP base only in the forfettario regime', () => {
    expect(enpapIncludesBollo(FORFETTARIO)).toBe(true)
    expect(enpapIncludesBollo(ORDINARIO)).toBe(false)
  })

  it('captions ENPAP with the rate, or bare when there is none', () => {
    expect(enpapLabel(2)).toBe('ENPAP 2%')
    expect(enpapLabel(4)).toBe('ENPAP 4%')
    expect(enpapLabel(0)).toBe('ENPAP')
  })

  it('keeps a hand-typed zero and ignores a null override', () => {
    expect(lineNetAmount({ quantity: 1, unit_price: 70, vat_rate: 0, amount_override: 0 })).toBe(0)
    expect(lineNetAmount({ quantity: 2, unit_price: 70, vat_rate: 0, amount_override: null })).toBe(140)
  })

  it('sends emptied fields as zero, never as NaN', () => {
    expect(toLineInput({ quantity: NaN, unit_price: 70, vat_rate: Number.NaN, amount_override: Number.NaN })).toEqual({
      description: '',
      quantity: 0,
      unit_price: 70,
      vat_rate: 0,
      amount_override: null,
    })
  })
})

const TAX_RULES = {
  inps_rate: 0.2607,
  forfettario_tax_rate_reduced: 5,
  forfettario_tax_rate_standard: 15,
}

describe('estimateForfettarioTax', () => {
  it('estimates taxes from annual revenue', () => {
    const estimate = estimateForfettarioTax(50_000, 78, TAX_RULES)
    expect(estimate.taxableIncome).toBe(39_000)
    expect(estimate.inpsContribution).toBe(10_167.3)
    expect(estimate.substituteTaxRate).toBe(15)
    expect(estimate.totalTax).toBe(estimate.inpsContribution + estimate.substituteTax)
  })

  it('uses the reduced 5% rate for the first five years', () => {
    expect(estimateForfettarioTax(50_000, 78, TAX_RULES, true).substituteTaxRate).toBe(5)
  })
})
