import type { CreateServiceInput } from '@/features/service/model/service'

export type ServiceField = 'name' | 'default_price' | 'vat_rate'
export type ServiceFormErrors = Partial<Record<ServiceField, string>>

const isNumber = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value)

/** Empty number inputs arrive as an empty string, so a missing tariff or rate is caught here rather than by the backend. */
export function validateServiceForm(form: Pick<CreateServiceInput, 'name' | 'default_price' | 'vat_rate'>): ServiceFormErrors {
  const errors: ServiceFormErrors = {}
  if (form.name.trim() === '') errors.name = 'Dai un nome alla prestazione.'
  if (!isNumber(form.default_price)) errors.default_price = 'Indica la tariffa, anche 0 se è gratuita.'
  else if (form.default_price < 0) errors.default_price = 'La tariffa non può essere negativa.'
  if (!isNumber(form.vat_rate)) errors.vat_rate = 'Indica l’IVA: 0 se la prestazione è esente.'
  else if (form.vat_rate < 0 || form.vat_rate > 100) errors.vat_rate = 'L’IVA va da 0 a 100.'
  return errors
}
