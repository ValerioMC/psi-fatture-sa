/** Read-only fiscal rules per calendar year. */
import { invoke } from '@tauri-apps/api/core'
import type { FiscalYearRules } from '@/features/fiscal/model/fiscal'

export const getFiscalYearRules = (year: number) =>
  invoke<FiscalYearRules>('get_fiscal_year_rules', { year })
