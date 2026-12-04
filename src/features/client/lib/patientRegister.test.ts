import { describe, expect, it } from 'vitest'
import { missingFields, registerFigures, type ClientForCompleteness, type RegisterEntry } from './patientRegister'

const complete: ClientForCompleteness = {
  client_type: 'persona_fisica',
  fiscal_code: 'RSSMRA80A01H501U',
  vat_number: undefined,
  address: 'Via Roma 1',
  city: 'Roma',
  zip_code: '00100',
  email: 'mario@example.it',
}

describe('missingFields', () => {
  it('returns nothing for a complete record', () => {
    expect(missingFields(complete)).toEqual([])
  })

  it('lists every gap in form order', () => {
    expect(missingFields({ ...complete, fiscal_code: ' ', zip_code: '', email: undefined })).toEqual(['codice fiscale', 'indirizzo', 'email'])
  })

  it('accepts a VAT number in place of the fiscal code for companies', () => {
    expect(missingFields({ ...complete, client_type: 'azienda', fiscal_code: '', vat_number: '01234567890' })).toEqual([])
    expect(missingFields({ ...complete, client_type: 'persona_fisica', fiscal_code: '', vat_number: '01234567890' })).toEqual(['codice fiscale'])
  })
})

describe('registerFigures', () => {
  const entry: RegisterEntry = { ...complete, sts_authorization: true }

  it('counts size, consent and gaps over the whole register', () => {
    const clients: RegisterEntry[] = [
      entry,
      { ...entry, sts_authorization: false, email: undefined },
      { ...entry, client_type: 'azienda', fiscal_code: '', vat_number: '01234567890', address: '' },
    ]
    const [size, consent, , incomplete] = registerFigures(clients, 2, 90)
    expect(size).toMatchObject({ value: '3', hint: 'di cui 1 azienda o ente' })
    expect(consent).toMatchObject({ value: '67%', hint: '2 su 3 autorizzano la trasmissione' })
    expect(incomplete).toMatchObject({ value: '2', hint: '1 senza CF o indirizzo · 1 senza email', tone: 'warn' })
  })

  it('shows a dash for patients in care until the invoices have loaded', () => {
    const [, , care] = registerFigures([entry, entry], null, 90)
    expect(care).toEqual({ label: 'In carico', value: '—', hint: 'fatturati negli ultimi 90 giorni' })
    expect(registerFigures([entry, entry], 1, 90)[2]).toMatchObject({ value: '1', hint: 'fatturati negli ultimi 90 giorni · 1 inattivo' })
  })

  it('says the register is ready when nothing is missing, and 0% consent when it is empty', () => {
    expect(registerFigures([entry], 1, 90)[3]).toMatchObject({ value: '0', tone: 'safe' })
    expect(registerFigures([], 0, 90)[1].value).toBe('0%')
  })
})
