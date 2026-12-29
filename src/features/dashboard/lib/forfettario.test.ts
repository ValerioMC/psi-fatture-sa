import { describe, expect, it } from 'vitest'
import { formatCurrency } from '@/common/lib/format'
import {
  projectYearEnd,
  readThreshold,
  thresholdAmount,
  thresholdBasisNote,
  thresholdSentence,
  thresholdSubtitle,
} from './forfettario'

describe('projectYearEnd', () => {
  it('extends the pace so far to the whole year', () => {
    // 1 July 2026 is day 182 of 365.
    expect(projectYearEnd(40_000, 2026, new Date(2026, 6, 1))).toBe(Math.round((40_000 / 182) * 365))
  })

  it('does not project a year other than the current one', () => {
    expect(projectYearEnd(40_000, 2025, new Date(2026, 6, 1))).toBeNull()
  })

  it('waits for a month of data before projecting', () => {
    expect(projectYearEnd(3_000, 2026, new Date(2026, 0, 20))).toBeNull()
  })
})

const RULES = { forfettario_threshold: 85_000 }
const RULES_2026 = {
  forfettario_threshold: 85_000,
  forfettario_income_threshold: 85_000,
  forfettario_threshold_on_collected: false,
}
const RULES_2027 = {
  forfettario_threshold: 85_000,
  forfettario_income_threshold: 100_000,
  forfettario_hard_threshold: 115_000,
  forfettario_threshold_on_collected: true,
}

describe('readThreshold', () => {
  it('is calm while far from the ceiling', () => {
    expect(readThreshold(30_000, 2026, RULES, new Date(2026, 8, 24)).level).toBe('ok')
  })

  it('warns when the pace leads past 85.000 €', () => {
    const reading = readThreshold(70_000, 2026, RULES, new Date(2026, 8, 24))
    expect(reading.projection).toBeGreaterThan(85_000)
    expect(reading.level).toBe('near')
  })

  it('warns at 85% of the ceiling even without a projection', () => {
    expect(readThreshold(73_000, 2025, RULES, new Date(2026, 8, 24)).level).toBe('near')
  })

  it('reports the ceiling as passed', () => {
    const reading = readThreshold(86_000, 2025, RULES, new Date(2026, 8, 24))
    expect(reading.level).toBe('over')
    expect(reading.ratio).toBeGreaterThan(1)
  })

  it('separates the four bands at 85.000, 100.000 and 115.000 € when measured on collected compensi', () => {
    const today = new Date(2028, 1, 1)

    const atVatLimit = readThreshold(85_000, 2027, RULES_2027, today)
    expect(atVatLimit.band).toBe('within_vat')
    expect(atVatLimit.level).toBe('near')

    const aboveVatLimit = readThreshold(85_000.01, 2027, RULES_2027, today)
    expect(aboveVatLimit.band).toBe('ordinary_vat_next_year')
    expect(aboveVatLimit.level).toBe('near')

    const atIncomeLimit = readThreshold(100_000, 2027, RULES_2027, today)
    expect(atIncomeLimit.band).toBe('ordinary_vat_next_year')
    expect(atIncomeLimit.level).toBe('near')

    const aboveIncomeLimit = readThreshold(100_000.01, 2027, RULES_2027, today)
    expect(aboveIncomeLimit.band).toBe('over_income')
    expect(aboveIncomeLimit.level).toBe('over')
    expect(aboveIncomeLimit.ratio).toBeGreaterThan(1)

    expect(readThreshold(115_000, 2027, RULES_2027, today).band).toBe('over_income')
    expect(readThreshold(115_000.01, 2027, RULES_2027, today).band).toBe('out_this_year')
  })
})

describe('thresholdAmount, subtitle and sentences', () => {
  it('picks invoiced net up to 2026 and collected compensi from 2027', () => {
    const data = { total_net_revenue: 60_000, collected_compensi: 52_000 }
    expect(thresholdAmount(data, RULES_2026)).toBe(60_000)
    expect(thresholdAmount(data, RULES_2027)).toBe(52_000)
    expect(thresholdSubtitle(2026, RULES_2026)).toBe('Compensi fatturati nel 2026, esclusi bollo e ENPAP')
    expect(thresholdSubtitle(2027, RULES_2027)).toBe('Compensi incassati nel 2027')
  })

  it('writes the two-threshold messages on collected compensi without changing 2026', () => {
    const past2026 = readThreshold(86_000, 2026, RULES_2026, new Date(2027, 1, 1))
    expect(thresholdSentence(past2026, RULES_2026)).toBe(`Soglia superata di ${formatCurrency(1_000)}.`)

    const midBand = readThreshold(90_000, 2027, RULES_2027, new Date(2028, 1, 1))
    expect(thresholdSentence(midBand, RULES_2027)).toBe(
      "Dall'anno prossimo applichi l'IVA; resti forfettario per le imposte.",
    )

    const topBand = readThreshold(101_000, 2027, RULES_2027, new Date(2028, 1, 1))
    expect(thresholdSentence(topBand, RULES_2027)).toBe('IVA dovuta da subito; per le imposte resti forfettario fino a fine anno.')

    const pastExit = readThreshold(116_000, 2027, RULES_2027, new Date(2028, 1, 1))
    expect(thresholdSentence(pastExit, RULES_2027)).toBe("Sei fuori dal forfettario per tutto l'anno: senti il commercialista.")
  })
})

describe('thresholdBasisNote', () => {
  it('names the invoiced total and what it contains beyond the compensi', () => {
    expect(thresholdBasisNote(85_200, 87_512)).toBe(
      `Il totale fatturato (${formatCurrency(87_512)}) comprende anche bollo e contributo ENPAP, che non contano per la soglia.`,
    )
  })

  it('stays silent when the total is the compensi', () => {
    expect(thresholdBasisNote(1_000, 1_000)).toBeNull()
    expect(thresholdBasisNote(0, 0)).toBeNull()
  })

  it('explains the collected-compensi basis when the year rules measure on collected', () => {
    expect(thresholdBasisNote(50_000, 50_000, RULES_2027)).toBe(
      "Conta solo l'incassato dell'anno, bollo compreso; sono esclusi contributo ENPAP e IVA.",
    )
  })
})
