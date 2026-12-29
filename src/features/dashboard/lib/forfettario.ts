/**
 * The forfettario revenue ceiling, with two year-dependent regimes:
 * - Up to 2026 (`forfettario_threshold_on_collected: false`): measured on invoiced net
 *   against the €85.000 threshold (immediate exit above €100.000).
 * - From 2027 (`forfettario_threshold_on_collected: true`): measured on collected compensi
 *   (paid invoices by `paid_date`, stamp duty included, excluding ENPAP and VAT) across four
 *   bands: up to €85.000 (full forfettario), above €85.000 up to €100.000 (ordinary VAT from
 *   the next year while remaining forfettario for income tax), above €100.000 up to €115.000
 *   (VAT due immediately, forfettario until year end), and above €115.000 (out for the whole year).
 */

import type { FiscalYearRules } from '@/features/fiscal/model/fiscal'
import type { DashboardData } from '@/features/dashboard/model/dashboard'
import { formatCurrency, formatCurrencyCompact } from '@/common/lib/format'

/** Share of the threshold at which the meter starts warning. */
const NEAR_RATIO = 0.85

export type ThresholdLevel = 'ok' | 'near' | 'over'

export type ThresholdBand = 'within_vat' | 'ordinary_vat_next_year' | 'over_income' | 'out_this_year'

/** Short warning beside the compact meter, for years measured on collected compensi. */
export const THRESHOLD_BAND_NOTE: Record<ThresholdBand, string | null> = {
  within_vat: null,
  ordinary_vat_next_year: "IVA dall'anno prossimo",
  over_income: 'IVA dovuta da subito',
  out_this_year: 'Fuori dal forfettario',
}

export type ThresholdRules = Pick<FiscalYearRules, 'forfettario_threshold'> &
  Partial<
    Pick<
      FiscalYearRules,
      'forfettario_income_threshold' | 'forfettario_hard_threshold' | 'forfettario_threshold_on_collected'
    >
  >

export interface ThresholdReading {
  /** Compensi so far in the year (invoiced net up to 2026, collected compensi from 2027). */
  amount: number
  /** Linear projection to 31 December; null for a year that is already over or not started. */
  projection: number | null
  level: ThresholdLevel
  band: ThresholdBand
  /** amount / active ceiling, not clamped: 1.1 means 10% over. */
  ratio: number
}

function dayOfYear(date: Date): number {
  const start = Date.UTC(date.getFullYear(), 0, 1)
  const now = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())
  return Math.floor((now - start) / 86_400_000) + 1
}

function daysInYear(year: number): number {
  return (Date.UTC(year + 1, 0, 1) - Date.UTC(year, 0, 1)) / 86_400_000
}

/**
 * Projects year-end compensi from the pace so far. Only meaningful for the
 * current year and only after the first month, when a run-rate means something.
 */
export function projectYearEnd(amountSoFar: number, year: number, today: Date = new Date()): number | null {
  if (year !== today.getFullYear()) return null
  const elapsedDays = dayOfYear(today)
  if (elapsedDays < 31 || amountSoFar <= 0) return null
  return Math.round((amountSoFar / elapsedDays) * daysInYear(year))
}

/** Picks the dashboard figure the year's rules measure the threshold against. */
export function thresholdAmount(
  data: Pick<DashboardData, 'total_net_revenue' | 'collected_compensi'>,
  rules: Pick<FiscalYearRules, 'forfettario_threshold_on_collected'>,
): number {
  return rules.forfettario_threshold_on_collected ? data.collected_compensi : data.total_net_revenue
}

/** Card subtitle naming what the threshold meter measures for the displayed year. */
export function thresholdSubtitle(
  year: number,
  rules: Pick<FiscalYearRules, 'forfettario_threshold_on_collected'>,
): string {
  if (rules.forfettario_threshold_on_collected) {
    return `Compensi incassati nel ${year}`
  }
  return `Compensi fatturati nel ${year}, esclusi bollo e ENPAP`
}

/** Reads the meter: where the year stands, which band it falls in, and where it is heading. */
export function readThreshold(
  amountSoFar: number,
  year: number,
  rules: ThresholdRules,
  today: Date = new Date(),
): ThresholdReading {
  const vatLimit = rules.forfettario_threshold
  const onCollected = rules.forfettario_threshold_on_collected ?? false
  const incomeLimit = rules.forfettario_income_threshold ?? vatLimit
  const projection = projectYearEnd(amountSoFar, year, today)
  const heading = projection ?? amountSoFar

  if (!onCollected) {
    const ratio = amountSoFar / vatLimit
    let level: ThresholdLevel = 'ok'
    if (amountSoFar > vatLimit) level = 'over'
    else if (heading > vatLimit || ratio >= NEAR_RATIO) level = 'near'
    const band: ThresholdBand = amountSoFar > vatLimit ? 'over_income' : 'within_vat'
    return { amount: amountSoFar, projection, level, band, ratio }
  }

  const ratio = amountSoFar / incomeLimit
  if (amountSoFar > incomeLimit) {
    const exitLimit = rules.forfettario_hard_threshold ?? Number.POSITIVE_INFINITY
    const band: ThresholdBand = amountSoFar > exitLimit ? 'out_this_year' : 'over_income'
    return { amount: amountSoFar, projection, level: 'over', band, ratio }
  }
  if (amountSoFar > vatLimit) {
    return { amount: amountSoFar, projection, level: 'near', band: 'ordinary_vat_next_year', ratio }
  }
  const level: ThresholdLevel = heading > vatLimit || amountSoFar / vatLimit >= NEAR_RATIO ? 'near' : 'ok'
  return { amount: amountSoFar, projection, level, band: 'within_vat', ratio }
}

/** Main explanatory line under the meter, driven by the year's rules and band. */
export function thresholdSentence(
  reading: ThresholdReading,
  rules: Pick<
    FiscalYearRules,
    'forfettario_threshold' | 'forfettario_income_threshold' | 'forfettario_threshold_on_collected'
  >,
): string {
  const { projection, level, band, amount } = reading
  const vatLimit = rules.forfettario_threshold
  const incomeLimit = rules.forfettario_income_threshold

  if (!rules.forfettario_threshold_on_collected) {
    if (level === 'over') return `Soglia superata di ${formatCurrency(amount - vatLimit)}.`
    if (projection === null) return `Margine residuo: ${formatCurrency(vatLimit - amount)}.`
    if (projection > vatLimit) return `A questo ritmo chiuderai l'anno a circa ${formatCurrency(projection)}, oltre la soglia.`
    return `A questo ritmo chiuderai l'anno a circa ${formatCurrency(projection)}.`
  }

  if (band === 'out_this_year') return "Sei fuori dal forfettario per tutto l'anno: senti il commercialista."
  if (band === 'over_income') return 'IVA dovuta da subito; per le imposte resti forfettario fino a fine anno.'
  if (band === 'ordinary_vat_next_year') return "Dall'anno prossimo applichi l'IVA; resti forfettario per le imposte."
  if (projection === null) return `Margine residuo sulla soglia IVA: ${formatCurrency(vatLimit - amount)}.`
  if (projection > incomeLimit) {
    return `A questo ritmo chiuderai l'anno a circa ${formatCurrency(projection)}, oltre i ${formatCurrencyCompact(incomeLimit)}.`
  }
  if (projection > vatLimit) {
    return `A questo ritmo chiuderai l'anno a circa ${formatCurrency(projection)}, oltre la soglia IVA di ${formatCurrencyCompact(vatLimit)}.`
  }
  return `A questo ritmo chiuderai l'anno a circa ${formatCurrency(projection)}.`
}

/**
 * Explains what the threshold figure includes. On invoiced net (up to 2026) it clarifies why
 * the total invoiced is higher (bollo and ENPAP); on collected compensi (from 2027) it states
 * that only collected invoices count, bollo included, excluding ENPAP and VAT.
 */
export function thresholdBasisNote(
  compensi: number,
  totalInvoiced: number,
  rules?: Pick<FiscalYearRules, 'forfettario_threshold_on_collected'>,
): string | null {
  if (rules?.forfettario_threshold_on_collected) {
    return "Conta solo l'incassato dell'anno, bollo compreso; sono esclusi contributo ENPAP e IVA."
  }
  if (totalInvoiced - compensi < 0.005) return null
  return `Il totale fatturato (${formatCurrency(totalInvoiced)}) comprende anche bollo e contributo ENPAP, che non contano per la soglia.`
}
