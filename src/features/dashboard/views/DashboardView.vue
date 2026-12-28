<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { ArrowRight, BarChart3, Calculator, CalendarRange, CircleCheck, FilePen, FileText, Gauge, Hourglass, LayoutGrid, ListChecks, Receipt, TriangleAlert } from 'lucide-vue-next'
import { getDashboard, getOrdinaryVatStatus } from '@/features/dashboard/api/dashboardApi'
import { listInvoices, previewMonthlyInvoices } from '@/features/invoice/api/invoiceApi'
import type { DashboardData, OrdinaryVatStatus } from '@/features/dashboard/model/dashboard'
import type { FiscalYearRules } from '@/features/fiscal/model/fiscal'
import type { Invoice } from '@/features/invoice/model/invoice'
import PageHeader from '@/components/ui/PageHeader.vue'
import PeriodStepper from '@/components/ui/PeriodStepper.vue'
import AppCard from '@/components/ui/AppCard.vue'
import AppButton from '@/components/ui/AppButton.vue'
import CardHeader from '@/components/ui/CardHeader.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import SegmentedControl from '@/components/ui/SegmentedControl.vue'
import StatusBadge from '@/components/ui/StatusBadge.vue'
import InvoiceSeal from '@/components/ui/InvoiceSeal.vue'
import PatientMonogram from '@/components/ui/PatientMonogram.vue'
import MonthlyBars from '@/features/dashboard/components/MonthlyBars.vue'
import ThresholdMeter from '@/features/dashboard/components/ThresholdMeter.vue'
import TaxSplit from '@/features/dashboard/components/TaxSplit.vue'
import { useConfigStore } from '@/features/settings/store/config'
import { useFiscalStore } from '@/features/fiscal/store/fiscal'
import { errorMessage } from '@/common/store/toast'
import { formatCurrency, formatCurrencyCompact, formatDateShort, splitCurrency, ITALIAN_MONTHS } from '@/common/lib/format'
import { collectionRate as collectionRateOf, greeting as greetingFor, previousMonth, taxEstimate as estimateTax, unbilledMonth, type UnbilledMonth } from '@/features/dashboard/lib/dashboard'
import { thresholdAmount, thresholdSubtitle } from '@/features/dashboard/lib/forfettario'
import { issuedAverage, monthColumns } from '@/features/dashboard/lib/monthlyChart'
import { summariseAttention, type Attention } from '@/features/invoice/lib/attention'
import { draftByMonth, pendingByMonth } from '@/features/invoice/lib/monthlyPending'
import { plural } from '@/common/lib/labels'
import { useTweenedNumber } from '@/common/composables/useTweenedNumber'

const router = useRouter()
const configStore = useConfigStore()
const fiscalStore = useFiscalStore()

const now = new Date()
const currentYear = now.getFullYear()
const currentMonth = now.getMonth() + 1

const selectedYear = ref(currentYear)
const data = ref<DashboardData | null>(null)
const fiscalRules = ref<FiscalYearRules | null>(null)
const ordinaryVat = ref<OrdinaryVatStatus | null>(null)
const ordinaryVatRules = ref<FiscalYearRules | null>(null)
const yearInvoices = ref<Invoice[]>([])
const unbilled = ref<UnbilledMonth | null>(null)
const loading = ref(true)
const error = ref<string | null>(null)
const firstFiveYears = ref(false)

const greeting = computed(() => greetingFor(now.getHours(), configStore.config?.first_name))

/**
 * The sessions of last month that were held but never invoiced: the most
 * common thing left undone at the start of a month.
 */
async function loadUnbilled(): Promise<void> {
  unbilled.value = null
  if (selectedYear.value !== currentYear) return
  const { year, month } = previousMonth(currentYear, currentMonth)
  unbilled.value = unbilledMonth(await previewMonthlyInvoices(year, month), year, month)
}

async function load(): Promise<void> {
  loading.value = true
  error.value = null
  try {
    const [dashboard, invoices, rules, vatStatus] = await Promise.all([
      getDashboard(selectedYear.value),
      listInvoices({ year: selectedYear.value }),
      fiscalStore.loadYear(selectedYear.value),
      getOrdinaryVatStatus(),
      loadUnbilled(),
    ])
    data.value = dashboard
    yearInvoices.value = invoices
    fiscalRules.value = rules
    ordinaryVat.value = vatStatus
    ordinaryVatRules.value = vatStatus.should_propose ? await fiscalStore.loadYear(vatStatus.year) : null
  } catch (cause) {
    error.value = errorMessage(cause)
    data.value = null
  } finally {
    loading.value = false
  }
}

function shiftYear(delta: number): void {
  selectedYear.value += delta
  void load()
}

const shownRevenue = useTweenedNumber(() => data.value?.total_revenue ?? null)
const shownPaid = useTweenedNumber(() => data.value?.paid_revenue ?? null)
const shownUnpaid = useTweenedNumber(() => data.value?.unpaid_revenue ?? null)
const hero = computed(() => splitCurrency(shownRevenue.value))
const collectionRate = computed(() => collectionRateOf(data.value))

const isForfettario = computed(() => configStore.config?.tax_regime !== 'ordinario')

const taxEstimate = computed(() => {
  if (!data.value || !configStore.config || !fiscalRules.value) return null
  return estimateTax(data.value.total_net_revenue, configStore.config.coefficient, isForfettario.value, firstFiveYears.value, fiscalRules.value)
})

const attention = computed<Attention>(() => summariseAttention(yearInvoices.value))
const monthlyPending = computed(() => pendingByMonth(yearInvoices.value))
const monthlyDrafts = computed(() => draftByMonth(yearInvoices.value))
const chartCurrentMonth = computed(() => (selectedYear.value === currentYear ? currentMonth : null))
const columns = computed(() => monthColumns(data.value?.monthly_revenue ?? [], monthlyPending.value, monthlyDrafts.value))
const average = computed(() => issuedAverage(columns.value, chartCurrentMonth.value))
const nothingToDo = computed(
  () => attention.value.overdue.count === 0 && attention.value.drafts.count === 0 && unbilled.value === null,
)

const rateOptions = computed(() => {
  const rules = fiscalRules.value
  if (!rules) return []
  return [
    { value: true, label: `${rules.forfettario_tax_rate_reduced}% (primi 5 anni)` },
    { value: false, label: `${rules.forfettario_tax_rate_standard}%` },
  ]
})

onMounted(load)
</script>

<template>
  <div>
    <PageHeader :title="`Panoramica ${selectedYear}`" :icon="LayoutGrid">
      <template #eyebrow>{{ greeting }}</template>
      <PeriodStepper
        :label="String(selectedYear)"
        previous-label="Anno precedente"
        next-label="Anno successivo"
        :can-next="selectedYear < currentYear"
        @previous="shiftYear(-1)"
        @next="shiftYear(1)"
      />
    </PageHeader>

    <div class="page pt-6 pb-12">
      <!-- First load: the same shapes the page will have. Changing year keeps the page, and its figures glide to the new ones. -->
      <div v-if="loading && data === null" class="space-y-5" role="status" aria-busy="true" aria-live="polite">
        <span class="sr-only">Caricamento della panoramica</span>
        <div class="grid gap-5 rounded-card border border-border bg-surface-raised p-6 @min-[48rem]/pane:grid-cols-[20rem_1fr]">
          <div class="space-y-3"><div class="skeleton h-3 w-24" /><div class="skeleton h-12 w-48" /><div class="skeleton h-3 w-32" /></div>
          <div class="skeleton h-48" />
        </div>
        <div class="grid gap-5 @min-[44rem]/pane:grid-cols-2">
          <div v-for="index in 2" :key="index" class="h-64 rounded-card border border-border bg-surface-raised p-5"><div class="skeleton h-3 w-24" /></div>
        </div>
        <div class="grid gap-5 @min-[56rem]/pane:grid-cols-[minmax(20rem,26rem)_minmax(0,1fr)]">
          <div v-for="index in 2" :key="index" class="h-64 rounded-card border border-border bg-surface-raised p-5"><div class="skeleton h-3 w-24" /></div>
        </div>
      </div>

      <EmptyState
        v-else-if="error"
        :icon="TriangleAlert"
        title="Non è stato possibile caricare la panoramica"
        :description="error"
      >
        <AppButton @click="load">Riprova</AppButton>
      </EmptyState>

      <div v-else-if="data && fiscalRules" class="space-y-5">
        <div
          v-if="ordinaryVat?.should_propose && ordinaryVatRules"
          class="flex flex-wrap items-center justify-between gap-4 rounded-card border border-warn-line bg-warn-soft px-5 py-4 @min-[48rem]/pane:flex-nowrap"
          role="status"
        >
          <div class="flex min-w-0 flex-1 items-start gap-3">
            <span class="icon-chip shrink-0" style="--chip: var(--warn)" aria-hidden="true">
              <TriangleAlert :size="16" :stroke-width="1.8" />
            </span>
            <div class="min-w-0">
              <p class="text-base font-medium text-text">
                IVA ordinaria per il {{ ordinaryVat.year }} da confermare
              </p>
              <p class="mt-0.5 text-sm text-text-muted">
                Nel {{ ordinaryVat.year - 1 }} hai incassato
                <span class="tabular font-medium text-text">{{ formatCurrency(ordinaryVat.previous_year_collected) }}</span>
                di compensi, oltre la soglia IVA di {{ formatCurrencyCompact(ordinaryVatRules.forfettario_threshold) }} e entro {{ formatCurrencyCompact(ordinaryVatRules.forfettario_income_threshold) }}. Conferma nelle impostazioni se applicare l’IVA ordinaria.
              </p>
            </div>
          </div>
          <AppButton variant="secondary" size="sm" :icon-right="ArrowRight" to="/settings/invoicing">
            Vai a Fatturazione
          </AppButton>
        </div>

        <!-- ── The year in one sheet: the hero figure and its months ─────────── -->
        <AppCard class="grid grid-cols-1 @min-[48rem]/pane:grid-cols-[20rem_1fr]" :padded="false">
          <div class="hero-figure relative flex flex-col overflow-hidden rounded-t-card p-6 @min-[48rem]/pane:rounded-l-card @min-[48rem]/pane:rounded-tr-none">
            <p class="label-quiet flex items-center gap-2">
              <span class="icon-chip icon-chip-sm" aria-hidden="true"><Receipt :size="13" :stroke-width="1.9" /></span>
              Fatturato {{ selectedYear }}
            </p>
            <p class="tabular mt-3 whitespace-nowrap font-semibold tracking-[-0.025em] text-text" aria-hidden="true">
              <span class="text-[3.25rem] leading-none">{{ hero.whole }}</span><span class="text-2xl text-text-muted">{{ hero.fraction }}</span>
              <span class="ml-1 text-2xl text-text-subtle">{{ hero.symbol }}</span>
            </p>
            <span class="sr-only" aria-live="polite">{{ formatCurrency(data.total_revenue) }}</span>
            <p class="mt-2 text-sm text-text-muted">
              {{ plural(data.total_invoices, 'fattura', 'fatture') }}<template v-if="data.draft_invoices > 0">, di cui {{ plural(data.draft_invoices, 'bozza', 'bozze') }}</template>
            </p>

            <div class="mt-auto pt-6">
              <dl class="grid grid-cols-2 gap-x-4">
                <div class="min-w-0">
                  <dt class="label-quiet">Incassato <span class="tabular text-text-subtle">{{ collectionRate }}%</span></dt>
                  <dd class="tabular mt-0.5 truncate text-lg font-semibold text-text">{{ formatCurrency(shownPaid) }}</dd>
                </div>
                <div class="min-w-0">
                  <dt class="label-quiet">Da incassare</dt>
                  <dd class="tabular mt-0.5 truncate text-lg font-semibold text-text">{{ formatCurrency(shownUnpaid) }}</dd>
                </div>
              </dl>
              <div class="mt-3 h-1.5 overflow-hidden rounded-full bg-safe/15" aria-hidden="true">
                <div class="h-full rounded-full bg-safe transition-[width] duration-(--duration-glide) ease-out-expo" :style="{ width: `${collectionRate}%` }" />
              </div>
            </div>
          </div>

          <div class="flex flex-col border-t border-border @min-[48rem]/pane:border-t-0 @min-[48rem]/pane:border-l">
            <CardHeader title="Fatturato per mese" subtitle="Incassato, da incassare e bozze" :icon="BarChart3">
              <p v-if="average !== null" class="flex items-center gap-2 whitespace-nowrap text-xs text-text-subtle">
                <span class="w-3.5 border-t border-dashed border-accent" aria-hidden="true" />
                Media mensile <span class="tabular font-semibold text-text">{{ formatCurrencyCompact(average) }}</span>
              </p>
            </CardHeader>
            <MonthlyBars class="flex-1 px-5 pb-5" :columns="columns" :average="average" :current-month="chartCurrentMonth" />
          </div>
        </AppCard>

        <!-- ── Two instruments: ceiling and tax ────────────────────────────── -->
        <div class="grid grid-cols-1 gap-5 @min-[44rem]/pane:grid-cols-2">
          <AppCard v-if="isForfettario" class="flex flex-col" :padded="false">
            <CardHeader title="Soglia forfettario" :subtitle="thresholdSubtitle(selectedYear, fiscalRules)" :icon="Gauge" />
            <div class="flex flex-1 flex-col px-5 pb-5">
              <ThresholdMeter class="flex-1" :amount="thresholdAmount(data, fiscalRules)" :total-invoiced="data.total_revenue" :year="selectedYear" :rules="fiscalRules" />
            </div>
          </AppCard>

          <AppCard class="flex flex-col" :class="isForfettario ? '' : '@min-[44rem]/pane:col-span-2'" :padded="false">
            <CardHeader title="Stima fiscale" :subtitle="`Su ${formatCurrency(data.total_net_revenue)} di compensi`" :icon="Calculator" tone="safe" />
            <div class="flex flex-1 flex-col px-5 pb-5">
              <template v-if="taxEstimate">
                <TaxSplit v-bind="taxEstimate" />
                <div v-if="isForfettario" class="mt-5">
                  <SegmentedControl v-model="firstFiveYears" :options="rateOptions" label="Aliquota imposta sostitutiva" size="sm" block />
                </div>
                <p class="mt-auto pt-4 text-2xs text-text-subtle">Stima indicativa: non sostituisce il parere del commercialista.</p>
              </template>
              <p v-else class="flex flex-1 items-center justify-center text-center text-sm text-text-muted">La stima appare con la prima fattura dell'anno.</p>
            </div>
          </AppCard>
        </div>

        <!-- ── To do beside the latest invoices ────────────────────────────── -->
        <div class="grid grid-cols-1 gap-5 @min-[56rem]/pane:grid-cols-[minmax(20rem,26rem)_minmax(0,1fr)]">
          <AppCard class="flex flex-col" :padded="false">
            <CardHeader title="Da fare" subtitle="Quello che aspetta te" :icon="ListChecks" :tone="attention.overdue.count > 0 ? 'danger' : 'accent'" />
            <div v-if="nothingToDo" class="flex flex-1 flex-col items-center justify-center px-5 pb-8 pt-4 text-center">
              <CircleCheck :size="28" :stroke-width="1.5" class="text-safe" aria-hidden="true" />
              <p class="mt-2 text-base font-medium text-text">Tutto in ordine</p>
              <p class="text-sm text-text-muted">Nessuna scadenza superata, nessuna bozza in sospeso.</p>
            </div>
            <ul v-else class="px-2 pb-2">
              <li v-if="unbilled">
                <RouterLink
                  :to="{ path: '/invoices/monthly', query: { year: unbilled.year, month: unbilled.month } }"
                  class="group flex items-center gap-3 rounded-control px-3 py-2.5 transition-colors hover:bg-surface-hover focus-ring"
                >
                  <span class="icon-chip" style="--chip: var(--accent)"><CalendarRange :size="16" :stroke-width="1.75" aria-hidden="true" /></span>
                  <span class="min-w-0 flex-1">
                    <span class="block text-base font-medium text-text">Fattura le sedute di {{ ITALIAN_MONTHS[unbilled.month - 1] }}</span>
                    <span class="block text-sm text-text-muted">{{ plural(unbilled.sessions, 'seduta svolta', 'sedute svolte') }} · {{ formatCurrency(unbilled.amount) }}</span>
                  </span>
                  <ArrowRight :size="15" class="text-text-subtle transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                </RouterLink>
              </li>
              <li v-if="attention.overdue.count > 0">
                <RouterLink
                  :to="{ path: '/invoices', query: { status: 'overdue', year: selectedYear } }"
                  class="group flex items-center gap-3 rounded-control px-3 py-2.5 transition-colors hover:bg-surface-hover focus-ring"
                >
                  <span class="icon-chip" style="--chip: var(--danger)"><TriangleAlert :size="16" :stroke-width="1.75" aria-hidden="true" /></span>
                  <span class="min-w-0 flex-1">
                    <span class="block text-base font-medium text-text">{{ plural(attention.overdue.count, 'fattura scaduta', 'fatture scadute') }}</span>
                    <span class="block text-sm text-text-muted">{{ formatCurrency(attention.overdue.amount) }} da sollecitare</span>
                  </span>
                  <ArrowRight :size="15" class="text-text-subtle transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                </RouterLink>
              </li>
              <li v-if="attention.drafts.count > 0">
                <RouterLink
                  :to="{ path: '/invoices', query: { status: 'draft', year: selectedYear } }"
                  class="group flex items-center gap-3 rounded-control px-3 py-2.5 transition-colors hover:bg-surface-hover focus-ring"
                >
                  <span class="icon-chip" style="--chip: var(--text-muted)"><FilePen :size="16" :stroke-width="1.75" aria-hidden="true" /></span>
                  <span class="min-w-0 flex-1">
                    <span class="block text-base font-medium text-text">{{ plural(attention.drafts.count, 'bozza da emettere', 'bozze da emettere') }}</span>
                    <span class="block text-sm text-text-muted">{{ formatCurrency(attention.drafts.amount) }} in totale</span>
                  </span>
                  <ArrowRight :size="15" class="text-text-subtle transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                </RouterLink>
              </li>
              <li v-if="attention.awaiting.count > 0">
                <RouterLink
                  :to="{ path: '/invoices', query: { status: 'issued', year: selectedYear } }"
                  class="group flex items-center gap-3 rounded-control px-3 py-2.5 transition-colors hover:bg-surface-hover focus-ring"
                >
                  <span class="icon-chip" style="--chip: var(--warn)"><Hourglass :size="16" :stroke-width="1.75" aria-hidden="true" /></span>
                  <span class="min-w-0 flex-1">
                    <span class="block text-base font-medium text-text">{{ plural(attention.awaiting.count, 'fattura in attesa', 'fatture in attesa') }}</span>
                    <span class="block text-sm text-text-muted">{{ formatCurrency(attention.awaiting.amount) }} non ancora scadute</span>
                  </span>
                  <ArrowRight :size="15" class="text-text-subtle transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                </RouterLink>
              </li>
            </ul>
          </AppCard>

          <AppCard :padded="false">
            <CardHeader title="Fatture recenti" :subtitle="`Le ultime emesse nel ${selectedYear}`" :icon="FileText">
              <AppButton variant="ghost" size="sm" :icon-right="ArrowRight" to="/invoices">Tutte le fatture</AppButton>
            </CardHeader>

            <EmptyState
              v-if="data.recent_invoices.length === 0"
              :icon="FileText"
              :bordered="false"
              :title="`Nessuna fattura nel ${selectedYear}`"
              description="Le fatture che emetti compariranno qui."
            >
              <AppButton variant="primary" to="/invoices/new">Nuova fattura</AppButton>
            </EmptyState>

            <ul v-else class="border-t border-border">
              <li v-for="invoice in data.recent_invoices" :key="invoice.id" class="border-b border-border last:border-b-0">
                <button
                  type="button"
                  class="grid h-row w-full grid-cols-[1.25rem_minmax(0,1fr)_5.5rem_6rem] items-center gap-3 px-5 text-left transition-[background-color,box-shadow] hover:bg-surface-hover hover:shadow-[inset_2px_0_0_var(--accent)] focus-ring"
                  @click="router.push(`/invoices/${invoice.id}`)"
                >
                  <InvoiceSeal :status="invoice.status" :issue-date="invoice.issue_date" :due-date="invoice.due_date" :size="18" />
                  <span class="flex min-w-0 items-center gap-2.5">
                    <PatientMonogram :name="invoice.client_name" size="sm" />
                    <span class="min-w-0">
                      <span class="block truncate text-base text-text">{{ invoice.client_name }}</span>
                      <span class="tabular block truncate text-xs text-text-subtle">N. {{ invoice.invoice_number }} · {{ formatDateShort(invoice.issue_date) }}</span>
                    </span>
                  </span>
                  <span class="tabular text-right text-base font-medium text-text">{{ formatCurrency(invoice.total_due) }}</span>
                  <span class="flex justify-end"><StatusBadge type="invoice" :status="invoice.status" /></span>
                </button>
              </li>
            </ul>
          </AppCard>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* The year's figure sits on a faint wash of ink, rising from the bottom corner like a watermark. */
.hero-figure {
  background:
    radial-gradient(120% 70% at 0% 100%, color-mix(in srgb, var(--accent) 8%, transparent), transparent 70%),
    linear-gradient(180deg, transparent, color-mix(in srgb, var(--surface-sunken) 35%, transparent));
}
</style>
