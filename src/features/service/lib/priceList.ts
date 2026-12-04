import type { SummaryFigure } from '@/components/ui/types'
import { formatCurrency } from '@/common/lib/format'
import type { Service } from '@/features/service/model/service'

export type PricedService = Pick<Service, 'default_price' | 'is_active'>

export interface PriceBounds {
  min: number
  max: number
}

/** Cheapest and dearest tariff among the services still offered; 0 and 0 when none is. */
export function priceBounds(services: readonly PricedService[]): PriceBounds {
  const prices = services.filter((service) => service.is_active).map((service) => service.default_price)
  if (prices.length === 0) return { min: 0, max: 0 }
  return { min: Math.min(...prices), max: Math.max(...prices) }
}

/** Where a tariff sits between the cheapest and the dearest, as a bar width: never empty, full when all tariffs are equal. */
export function priceShare(price: number, { min, max }: PriceBounds): number {
  if (max === min) return 100
  return 18 + ((price - min) / (max - min)) * 82
}

export function vatLabel(vatRate: number): string {
  return vatRate > 0 ? `IVA ${vatRate}%` : 'Esente IVA'
}

/** The price list's four figures, over the services still offered. */
export function priceListFigures(services: readonly PricedService[]): SummaryFigure[] {
  const active = services.filter((service) => service.is_active)
  const { min, max } = priceBounds(services)
  const average = active.length > 0 ? active.reduce((sum, service) => sum + service.default_price, 0) / active.length : 0
  return [
    { label: 'Prestazioni attive', value: String(active.length), hint: 'Proposte in fattura e in agenda' },
    { label: 'Tariffa media', value: formatCurrency(average), hint: 'Sulle prestazioni attive' },
    { label: 'Fascia di tariffe', value: `${Math.round(min)} – ${Math.round(max)} €`, hint: 'Dalla più economica alla più alta' },
    { label: 'Archiviate', value: String(services.length - active.length), hint: 'Restano nello storico delle fatture' },
  ]
}
