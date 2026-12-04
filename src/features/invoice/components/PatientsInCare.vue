<script setup lang="ts">
/**
 * Tells the patient register how many of its patients were billed in the last
 * `CARE_WINDOW_DAYS`. Renders nothing itself: the register owns the figure's look.
 * `inCare` is null until the invoices have loaded.
 */
import { computed, onMounted, ref } from 'vue'
import { listInvoices } from '@/features/invoice/api/invoiceApi'
import type { Invoice } from '@/features/invoice/model/invoice'
import { patientsInCare } from '@/features/invoice/lib/patientInvoices'
import { useToastStore } from '@/common/store/toast'

const CARE_WINDOW_DAYS = 90

const props = defineProps<{ patientIds: readonly number[] }>()

const toast = useToastStore()
const invoices = ref<Invoice[] | null>(null)

const inCare = computed(() => {
  if (invoices.value === null) return null
  const billed = patientsInCare(invoices.value, CARE_WINDOW_DAYS)
  return props.patientIds.filter((id) => billed.has(id)).length
})

onMounted(async () => {
  try {
    invoices.value = await listInvoices({})
  } catch (error) {
    toast.notifyError(error, 'Fatture non caricate')
  }
})
</script>

<template>
  <slot :in-care="inCare" :window-days="CARE_WINDOW_DAYS" />
</template>
