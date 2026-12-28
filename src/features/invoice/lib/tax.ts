/**
 * Tax helpers for Italian psychologist invoices. Invoice totals are computed
 * only by the backend (`preview_invoice_totals`); here live the per-line
 * display helpers and the annual tax estimates.
 */
import type { FiscalYearRules, IrpefBracket } from '@/features/fiscal/model/fiscal'
import type { InvoiceLineInput } from '@/features/invoice/model/invoice'

export interface LineData {
  quantity: number
  unit_price: number
  vat_rate: number
  amount_override?: number | null
}

/** The profile settings that decide how an invoice is taxed. */
export interface TaxProfile {
  tax_regime: string
}

/** The line's taxable amount: the hand-typed one when set, otherwise quantity × unit price. */
export function lineNetAmount(line: LineData): number {
  const amount = hasAmountOverride(line)
    ? line.amount_override
    : sanitize(line.quantity) * sanitize(line.unit_price)
  return round2(sanitize(amount))
}

export function hasAmountOverride(line: LineData): line is LineData & { amount_override: number } {
  return line.amount_override !== undefined && line.amount_override !== null
}

/** The ENPAP caption for a rate; the bare name when no rate is known yet. */
export function enpapLabel(rate: number): string {
  return rate > 0 ? `ENPAP ${rate}%` : 'ENPAP'
}

/**
 * Whether the bollo concurs to the ENPAP base: in the forfettario regime it is
 * compenso (Interpello AdE); in ordinario never.
 */
export function enpapIncludesBollo(profile: TaxProfile): boolean {
  return profile.tax_regime === 'forfettario' || profile.tax_regime === 'forfettario_iva_ordinaria'
}

/**
 * A form line as the backend reads it: emptied number fields become zero, and an
 * emptied hand-typed amount falls back to quantity × price.
 */
export function toLineInput(line: LineData & { service_id?: number; description?: string }): InvoiceLineInput {
  return {
    service_id: line.service_id,
    description: line.description ?? '',
    quantity: Math.trunc(sanitize(line.quantity)),
    unit_price: sanitize(line.unit_price),
    vat_rate: sanitize(line.vat_rate),
    amount_override: hasAmountOverride(line) && Number.isFinite(line.amount_override) ? line.amount_override : null,
  }
}

/** Treats NaN (e.g. an emptied number input) as zero to keep previews stable. */
function sanitize(value: number): number {
  return Number.isFinite(value) ? value : 0
}

function round2(value: number): number {
  return Math.round(value * 100) / 100
}

// ── Annual tax estimation ──────────────────────────────────────────────────────

export type ForfettarioTaxRules = Pick<
  FiscalYearRules,
  'inps_rate' | 'forfettario_tax_rate_reduced' | 'forfettario_tax_rate_standard'
>

export type OrdinarioTaxRules = Pick<
  FiscalYearRules,
  'inps_rate' | 'irpef_brackets' | 'addizionale_regionale_rate' | 'addizionale_comunale_rate'
>

export interface ForfettarioTaxEstimate {
  annualRevenue: number
  taxableIncome: number
  substituteTaxRate: number
  inpsContribution: number
  taxableBaseAfterInps: number
  substituteTax: number
  totalTax: number
  netIncome: number
}

/**
 * Estimates annual forfettario taxes from total net compensation.
 */
export function estimateForfettarioTax(
  annualRevenue: number,
  coefficient: number,
  rules: ForfettarioTaxRules,
  firstFiveYears: boolean = false,
): ForfettarioTaxEstimate {
  const taxableIncome = round2(annualRevenue * coefficient / 100)
  const substituteTaxRate = firstFiveYears
    ? rules.forfettario_tax_rate_reduced
    : rules.forfettario_tax_rate_standard
  const inpsContribution = round2(taxableIncome * rules.inps_rate)
  const taxableBaseAfterInps = round2(taxableIncome - inpsContribution)
  const substituteTax = round2(taxableBaseAfterInps * substituteTaxRate / 100)
  const totalTax = round2(inpsContribution + substituteTax)
  const netIncome = round2(annualRevenue - totalTax)

  return {
    annualRevenue,
    taxableIncome,
    substituteTaxRate,
    inpsContribution,
    taxableBaseAfterInps,
    substituteTax,
    totalTax,
    netIncome,
  }
}

export interface OrdinarioTaxEstimate {
  annualRevenue: number
  estimatedCosts: number
  taxableIncome: number
  inpsContribution: number
  taxableBaseAfterInps: number
  irpef: number
  addizionaleRegionale: number
  addizionaleComunale: number
  totalTax: number
  netIncome: number
}

/**
 * Estimates annual ordinario taxes from total net compensation.
 */
export function estimateOrdinarioTax(
  annualRevenue: number,
  coefficient: number,
  rules: OrdinarioTaxRules,
): OrdinarioTaxEstimate {
  const estimatedCosts = round2(annualRevenue * (100 - coefficient) / 100)
  const taxableIncome = round2(annualRevenue * coefficient / 100)
  const inpsContribution = round2(taxableIncome * rules.inps_rate)
  const taxableBaseAfterInps = round2(taxableIncome - inpsContribution)
  const irpef = calculateIrpef(taxableBaseAfterInps, rules.irpef_brackets)
  const addizionaleRegionale = round2(taxableBaseAfterInps * rules.addizionale_regionale_rate)
  const addizionaleComunale = round2(taxableBaseAfterInps * rules.addizionale_comunale_rate)
  const totalTax = round2(inpsContribution + irpef + addizionaleRegionale + addizionaleComunale)
  const netIncome = round2(annualRevenue - totalTax)

  return {
    annualRevenue,
    estimatedCosts,
    taxableIncome,
    inpsContribution,
    taxableBaseAfterInps,
    irpef,
    addizionaleRegionale,
    addizionaleComunale,
    totalTax,
    netIncome,
  }
}

/**
 * Calculates progressive IRPEF tax from the year's brackets.
 */
function calculateIrpef(taxableIncome: number, brackets: readonly IrpefBracket[]): number {
  let tax = 0
  let remaining = taxableIncome

  for (const bracket of brackets) {
    if (remaining <= 0) break
    const span = bracket.upper === null ? remaining : bracket.upper - bracket.lower
    const bracketSize = Math.min(span, remaining)
    tax += round2(bracketSize * bracket.rate)
    remaining -= bracketSize
  }

  return round2(tax)
}
