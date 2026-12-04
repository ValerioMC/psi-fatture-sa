import { describe, expect, it } from 'vitest'
import { validateServiceForm } from './serviceForm'

const valid = { name: 'Colloquio', default_price: 80, vat_rate: 0 }

describe('validateServiceForm', () => {
  it('accepts a named service with a tariff and a rate, even a free exempt one', () => {
    expect(validateServiceForm(valid)).toEqual({})
    expect(validateServiceForm({ ...valid, default_price: 0 })).toEqual({})
  })

  it('asks for a name', () => {
    expect(validateServiceForm({ ...valid, name: '  ' }).name).toBe('Dai un nome alla prestazione.')
  })

  it('catches an emptied number input, which arrives as a string', () => {
    const emptied = { ...valid, default_price: '' as unknown as number, vat_rate: '' as unknown as number }
    expect(Object.keys(validateServiceForm(emptied))).toEqual(['default_price', 'vat_rate'])
  })

  it('refuses a negative tariff and a rate outside 0 to 100', () => {
    expect(validateServiceForm({ ...valid, default_price: -5 }).default_price).toBe('La tariffa non può essere negativa.')
    expect(validateServiceForm({ ...valid, vat_rate: 101 }).vat_rate).toBe('L’IVA va da 0 a 100.')
  })
})
