/** The professional profile and per-year VAT confirmations. */
import { invoke } from '@tauri-apps/api/core'
import type { ProfessionalConfig, UpsertConfigInput, VatYear } from '@/features/settings/model/config'

export const getConfig = () => invoke<ProfessionalConfig | null>('get_config')
export const upsertConfig = (input: UpsertConfigInput) =>
  invoke<ProfessionalConfig>('upsert_config', { input })
export const getVatYear = (year: number) => invoke<VatYear | null>('get_vat_year', { year })
export const setVatYear = (year: number, ordinaryVat: boolean) =>
  invoke<VatYear>('set_vat_year', { year, ordinaryVat })
