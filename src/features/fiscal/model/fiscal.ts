/** Progressive IRPEF income bracket; `upper` is null on the open-ended top bracket. */
export interface IrpefBracket {
  lower: number
  upper: number | null
  rate: number
}

/** Fiscal parameters in force for a calendar year, served read-only by the backend. */
export interface FiscalYearRules {
  from_year: number
  enpap_rate: number
  ritenuta_rate: number
  bollo_amount: number
  bollo_threshold: number
  bollo_threshold_includes_enpap: boolean
  forfettario_threshold: number
  forfettario_income_threshold: number
  forfettario_hard_threshold: number
  forfettario_ordinary_vat_allowed: boolean
  forfettario_threshold_on_collected: boolean
  forfettario_note: string
  exempt_note: string
  inps_rate: number
  irpef_brackets: IrpefBracket[]
  addizionale_regionale_rate: number
  addizionale_comunale_rate: number
  forfettario_tax_rate_reduced: number
  forfettario_tax_rate_standard: number
}
