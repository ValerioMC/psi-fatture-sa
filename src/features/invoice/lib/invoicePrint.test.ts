import { describe, expect, it } from 'vitest'
import {
  hasVat,
  legalNotes,
  paymentCondition,
  printedClientName,
  printedPaymentLabel,
} from './invoicePrint'

const PLAIN = {
  tax_regime: 'forfettario' as const,
  apply_enpap: false,
  contributo_enpap: 0,
  enpap_rate: 2,
  ritenuta_acconto: 0,
  total_tax: 0,
}
const ORDINARIO = { ...PLAIN, tax_regime: 'ordinario' as const }
const RULES_2026 = {
  forfettario_note:
    "Operazione senza applicazione dell'IVA effettuata ai sensi dell'art. 1, commi da 54 a 89, L. n. 190 del 2014 e modificato dalla L.n. 208 del 2015 e dalla L.n. 145 del 2018 – Regime Forfettario. Imposta non dovuta.",
  exempt_note: "Operazione esente da IVA ai sensi dell'art. 10, n. 18, DPR 633/72.",
  ritenuta_rate: 20,
}
const RULES_2027 = {
  forfettario_note:
    "Operazione senza applicazione dell'IVA effettuata ai sensi dell'art. 157 del D.Lgs. 19 gennaio 2026, n. 10 e degli artt. da 232 a 243 del D.Lgs. 19 giugno 2026, n. 117 – Regime Forfettario. Imposta non dovuta.",
  exempt_note:
    "Operazione esente da IVA ai sensi dell'art. 37, comma 1, lett. t), D.Lgs. 19 gennaio 2026, n. 10.",
  ritenuta_rate: 20,
}

describe('legalNotes', () => {
  it('says the VAT exemption on an ordinary-regime invoice without VAT', () => {
    expect(legalNotes(ORDINARIO, RULES_2026)).toEqual([
      "Operazione esente da IVA ai sensi dell'art. 10, n. 18, DPR 633/72.",
    ])
  })

  it('says nothing about exemption when the invoice carries VAT', () => {
    expect(legalNotes({ ...ORDINARIO, total_tax: 12 }, RULES_2026)).toEqual([])
  })

  it('cites the forfettario regime instead of the exemption', () => {
    const notes = legalNotes(PLAIN, RULES_2026)
    expect(notes).toHaveLength(1)
    expect(notes[0]).toContain('Regime Forfettario. Imposta non dovuta.')
  })

  it('puts forfettario and ENPAP in one paragraph', () => {
    const notes = legalNotes({ ...PLAIN, apply_enpap: true, contributo_enpap: 2 }, RULES_2026)
    expect(notes).toHaveLength(1)
    expect(notes[0]).toMatch(/Imposta non dovuta\. Contributo integrativo ENPAP 2% \(.*2,00.*\) addebitato/)
  })

  it('writes the rate the invoice was issued with', () => {
    const notes = legalNotes({ ...PLAIN, apply_enpap: true, contributo_enpap: 4, enpap_rate: 4 }, RULES_2026)
    expect(notes[0]).toMatch(/Contributo integrativo ENPAP 4% \(.*4,00.*\) addebitato/)
  })

  it('keeps ENPAP as its own paragraph before the exemption on the ordinary regime', () => {
    const notes = legalNotes({ ...ORDINARIO, apply_enpap: true, contributo_enpap: 2 }, RULES_2026)
    expect(notes).toHaveLength(2)
    expect(notes[0]).toContain('Contributo integrativo ENPAP')
    expect(notes[1]).toContain('esente da IVA')
  })

  it('prints ENPAP and VAT exemption without the forfettario note for forfettario_iva_ordinaria', () => {
    const hybrid = {
      ...PLAIN,
      tax_regime: 'forfettario_iva_ordinaria' as const,
      apply_enpap: true,
      contributo_enpap: 4.08,
      enpap_rate: 4,
    }
    const notes = legalNotes(hybrid, RULES_2026)
    expect(notes).toHaveLength(2)
    expect(notes[0]).toContain('Contributo integrativo ENPAP 4%')
    expect(notes[1]).toContain('esente da IVA')
    expect(notes.every((line) => !line.includes('Regime Forfettario'))).toBe(true)

    const taxed = legalNotes({ ...hybrid, total_tax: 22 }, RULES_2026)
    expect(taxed).toHaveLength(1)
    expect(taxed[0]).toContain('Contributo integrativo ENPAP 4%')
  })

  it('omits ENPAP when it was not applied or amounts to nothing', () => {
    expect(legalNotes({ ...ORDINARIO, apply_enpap: true, contributo_enpap: 0, total_tax: 5 }, RULES_2026)).toEqual([])
    expect(legalNotes({ ...ORDINARIO, apply_enpap: false, contributo_enpap: 2, total_tax: 5 }, RULES_2026)).toEqual([])
  })

  it('asks for the withholding with its amount only when there is one', () => {
    const notes = legalNotes({ ...ORDINARIO, total_tax: 5, ritenuta_acconto: 14 }, RULES_2026)
    expect(notes).toHaveLength(1)
    expect(notes[0]).toMatch(/^Si richiede di operare una ritenuta d'acconto del 20% pari a .*14,00/)
  })

  it('prints the 2027 Testo Unico wording for forfettario, exempt and hybrid invoices', () => {
    const forf = legalNotes({ ...PLAIN, apply_enpap: true, contributo_enpap: 4.08, enpap_rate: 4 }, RULES_2027)
    expect(forf).toHaveLength(1)
    expect(forf[0]).toContain(
      "art. 157 del D.Lgs. 19 gennaio 2026, n. 10 e degli artt. da 232 a 243 del D.Lgs. 19 giugno 2026, n. 117 – Regime Forfettario. Imposta non dovuta.",
    )
    expect(forf[0]).toMatch(/Contributo integrativo ENPAP 4% \(.*4,08.*\) addebitato ai sensi|Contributo integrativo ENPAP 4% \(.*4,08.*\) addebitato al cliente ai sensi dell'art\. 8, L\. 21\/86\./)

    const exemptOrd = legalNotes(ORDINARIO, RULES_2027)
    expect(exemptOrd).toEqual([
      "Operazione esente da IVA ai sensi dell'art. 37, comma 1, lett. t), D.Lgs. 19 gennaio 2026, n. 10.",
    ])

    const hybrid = legalNotes(
      { ...PLAIN, tax_regime: 'forfettario_iva_ordinaria', apply_enpap: true, contributo_enpap: 4.08, enpap_rate: 4 },
      RULES_2027,
    )
    expect(hybrid).toHaveLength(2)
    expect(hybrid[0]).toContain('Contributo integrativo ENPAP 4%')
    expect(hybrid[1]).toBe(
      "Operazione esente da IVA ai sensi dell'art. 37, comma 1, lett. t), D.Lgs. 19 gennaio 2026, n. 10.",
    )

    const withholding2027 = legalNotes({ ...ORDINARIO, total_tax: 5, ritenuta_acconto: 14 }, RULES_2027)
    expect(withholding2027).toHaveLength(1)
    expect(withholding2027[0]).toMatch(/^Si richiede di operare una ritenuta d'acconto del 20% pari a .*14,00/)
  })
})

describe('payment text', () => {
  it('prints the long label for cards and states a condition for every settled method', () => {
    expect(printedPaymentLabel('pos')).toBe('POS / Carta di credito')
    expect(paymentCondition('bonifico')).toBe('Pagamento a vista')
    expect(paymentCondition('contanti')).toBe('Contestuale alla prestazione')
    expect(paymentCondition('altro')).toBeUndefined()
  })
})

describe('names', () => {
  it('addresses a person first name first and a company by its name', () => {
    expect(printedClientName({ client_type: 'persona_fisica', first_name: 'Anna', last_name: 'Bianchi' })).toBe('Anna Bianchi')
    expect(printedClientName({ client_type: 'azienda', first_name: '', last_name: 'Studio Alfa' })).toBe('Studio Alfa')
  })

  it('sees VAT only when some tax was charged', () => {
    expect(hasVat({ total_tax: 0 })).toBe(false)
    expect(hasVat({ total_tax: 0.5 })).toBe(true)
  })
})
