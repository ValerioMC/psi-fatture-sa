import { defineStore } from 'pinia'
import { ref } from 'vue'
import { getFiscalYearRules } from '@/features/fiscal/api/fiscalApi'
import type { FiscalYearRules } from '@/features/fiscal/model/fiscal'

/** Cached read-only fiscal parameters per calendar year. */
export const useFiscalStore = defineStore('fiscal', () => {
  const byYear = ref<Record<number, FiscalYearRules>>({})
  const inFlight = new Map<number, Promise<FiscalYearRules>>()

  function forYear(year: number): FiscalYearRules | null {
    return byYear.value[year] ?? null
  }

  async function loadYear(year: number): Promise<FiscalYearRules> {
    const cached = byYear.value[year]
    if (cached) return cached

    const pending = inFlight.get(year)
    if (pending) return pending

    const request = getFiscalYearRules(year).then((rules) => {
      byYear.value = { ...byYear.value, [year]: rules }
      inFlight.delete(year)
      return rules
    }).catch((error) => {
      inFlight.delete(year)
      throw error
    })
    inFlight.set(year, request)
    return request
  }

  return { byYear, forYear, loadYear }
})
