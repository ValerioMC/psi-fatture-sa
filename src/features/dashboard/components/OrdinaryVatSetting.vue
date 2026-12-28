<script setup lang="ts">
/**
 * Per-year switch for applying ordinary VAT while staying in the forfettario
 * income-tax regime. Shown only in years whose fiscal rules allow it and while
 * the professional profile is forfettario.
 */
import { computed, onMounted, ref } from 'vue'
import { TriangleAlert } from 'lucide-vue-next'
import AppButton from '@/components/ui/AppButton.vue'
import ToggleSwitch from '@/components/ui/ToggleSwitch.vue'
import { getOrdinaryVatStatus } from '@/features/dashboard/api/dashboardApi'
import type { OrdinaryVatStatus } from '@/features/dashboard/model/dashboard'
import { useFiscalStore } from '@/features/fiscal/store/fiscal'
import type { FiscalYearRules } from '@/features/fiscal/model/fiscal'
import { setVatYear } from '@/features/settings/api/configApi'
import type { TaxRegime } from '@/features/settings/model/config'
import { formatCurrency, formatCurrencyCompact } from '@/common/lib/format'
import { useToastStore } from '@/common/store/toast'

const props = defineProps<{
  regime: TaxRegime
}>()

const fiscalStore = useFiscalStore()
const toast = useToastStore()

const status = ref<OrdinaryVatStatus | null>(null)
const rules = ref<FiscalYearRules | null>(null)
const saving = ref(false)

async function load(): Promise<void> {
  try {
    const current = await getOrdinaryVatStatus()
    status.value = current
    rules.value = await fiscalStore.loadYear(current.year)
  } catch {
    status.value = null
  }
}

const visible = computed(
  () => props.regime === 'forfettario' && status.value !== null && status.value.allowed && rules.value !== null,
)

const active = computed(() => status.value?.confirmed === true)

const description = computed(() => {
  if (!status.value || !rules.value) return ''
  const vatLimit = formatCurrencyCompact(rules.value.forfettario_threshold)
  const incomeLimit = formatCurrencyCompact(rules.value.forfettario_income_threshold)
  return `Nel ${status.value.year - 1} hai incassato ${formatCurrency(status.value.previous_year_collected)} di compensi (bollo compreso, esclusi ENPAP e IVA). Tra ${vatLimit} e ${incomeLimit} resti forfettario per le imposte, ma applichi l’IVA ordinaria.`
})

async function saveChoice(ordinaryVat: boolean): Promise<void> {
  if (!status.value || saving.value) return
  saving.value = true
  try {
    const saved = await setVatYear(status.value.year, ordinaryVat)
    status.value = {
      ...status.value,
      confirmed: saved.ordinary_vat,
      should_propose: false,
    }
    toast.notify(
      saved.ordinary_vat
        ? `IVA ordinaria attivata per il ${saved.year}`
        : `IVA ordinaria disattivata per il ${saved.year}`,
    )
  } catch (error) {
    toast.notifyError(error, 'Salvataggio non riuscito')
  } finally {
    saving.value = false
  }
}

onMounted(load)
</script>

<template>
  <div v-if="visible && status" class="mt-5 border-t border-border pt-5">
    <div
      v-if="status.should_propose"
      class="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-control border border-warn-line bg-warn-soft px-3.5 py-2.5 @min-[36rem]/settings:flex-nowrap"
      role="status"
    >
      <div class="flex min-w-0 flex-1 items-start gap-2.5">
        <TriangleAlert :size="16" :stroke-width="1.8" class="mt-0.5 shrink-0 text-warn" aria-hidden="true" />
        <p class="text-sm text-text">
          Conferma se per il <span class="tabular font-medium">{{ status.year }}</span> devi applicare l’IVA ordinaria sulle nuove fatture.
        </p>
      </div>
      <AppButton size="sm" variant="secondary" :disabled="saving" @click="saveChoice(false)">
        Resto senza IVA
      </AppButton>
    </div>

    <ToggleSwitch
      :model-value="active"
      :disabled="saving"
      :label="`IVA ordinaria nel ${status.year}`"
      :description="description"
      @update:model-value="saveChoice"
    />
  </div>
</template>
