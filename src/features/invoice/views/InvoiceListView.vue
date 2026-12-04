<script setup lang="ts">
/**
 * All invoices of a year. The year is loaded once; status and search filter
 * locally, so the status tabs can show their counts and typing never waits
 * on the database. Filters live in the URL, so the dashboard can link here
 * already filtered ("3 fatture scadute" → ?status=overdue).
 */
import { computed, onMounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import { CalendarRange, FileText, Pencil, Plus, Search, Trash2, X } from 'lucide-vue-next'
import { useInvoicesStore } from '@/features/invoice/store/invoices'
import { useToastStore } from '@/common/store/toast'
import { useEmailStore } from '@/features/email/store/email'
import { useStsStore } from '@/features/sts/store/sts'
import type { Invoice } from '@/features/invoice/model/invoice'
import PageHeader from '@/components/ui/PageHeader.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppCard from '@/components/ui/AppCard.vue'
import SegmentedControl from '@/components/ui/SegmentedControl.vue'
import StatusBadge from '@/components/ui/StatusBadge.vue'
import InvoiceDeliveryChips from '@/components/ui/InvoiceDeliveryChips.vue'
import PatientMonogram from '@/components/ui/PatientMonogram.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import SummaryStrip from '@/components/ui/SummaryStrip.vue'
import PaginationBar from '@/components/ui/PaginationBar.vue'
import SkeletonRows from '@/components/ui/SkeletonRows.vue'
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue'
import BulkInvoiceEmail from '@/features/email/components/BulkInvoiceEmail.vue'
import { useInvoiceListFilters } from '@/features/invoice/composables/useInvoiceListFilters'
import { useInvoiceSelection } from '@/features/invoice/composables/useInvoiceSelection'
import { useBulkInvoiceStatus } from '@/features/invoice/composables/useBulkInvoiceStatus'
import { useInvoiceDeletion } from '@/features/invoice/composables/useInvoiceDeletion'
import { usePagedRows } from '@/common/composables/usePagedRows'
import { PAGE_SIZES } from '@/common/lib/paging'
import { formatCurrency, formatDate } from '@/common/lib/format'
import { PAYMENT_METHOD_LABEL, plural } from '@/common/lib/labels'
import {
  BULK_STATUS_OPTIONS as BULK_OPTIONS,
  invoicesInStatus,
  isEmailable,
  searchInvoices,
  statusFilterOptions,
  summarise,
  summaryFigures,
  yearOptions,
} from '@/features/invoice/lib/invoiceList'

const router = useRouter()
const invoicesStore = useInvoicesStore()
const sts = useStsStore()
const email = useEmailStore()
const toast = useToastStore()
const currentYear = new Date().getFullYear()
const YEAR_OPTIONS = yearOptions(currentYear)

const { year, status, search, clearFilters } = useInvoiceListFilters(currentYear)
const searched = computed(() => searchInvoices(invoicesStore.invoices, search.value))
const statusOptions = computed(() => statusFilterOptions(searched.value))
const visible = computed(() => invoicesInStatus(searched.value, status.value))
const figures = computed(() => summaryFigures(summarise(visible.value), year.value))
const { page, pageSize, pageCount, rows } = usePagedRows(() => visible.value, () => [year.value, status.value, search.value])

const selection = useInvoiceSelection(() => rows.value, () => invoicesStore.invoices)
const { selected, allVisibleSelected, someVisibleSelected, toggleAll, toggle, clearSelection } = selection
const { bulkTarget, bulkConfirmOpen, bulkRunning, bulkBlastRadius, runBulk } = useBulkInvoiceStatus(selection)
const { toDelete, deleting, confirmDelete } = useInvoiceDeletion()

/** A paid invoice is due at the Sistema TS, so it always shows the chip; before that only once something was sent. */
function tsKindOf(invoice: Invoice) {
  const { kind } = sts.stateOf(invoice.id)
  return invoice.status === 'paid' || kind !== 'none' ? kind : null
}

function mailKindOf(invoice: Invoice) {
  const { kind } = email.stateOf(invoice.id)
  return email.loaded && (isEmailable(invoice) || kind !== 'none') ? kind : null
}

async function load(): Promise<void> {
  clearSelection()
  await invoicesStore.fetchInvoices({ year: year.value === 0 ? undefined : year.value })
  if (invoicesStore.error) toast.notifyError(invoicesStore.error, 'Caricamento non riuscito')
}

watch(year, load)
onMounted(() => {
  void load()
  // The Sistema TS and email marks are a courtesy: without them the list still works.
  sts.load().catch(() => undefined)
  email.load().catch(() => undefined)
})
</script>

<template>
  <div>
    <PageHeader title="Fatture" :icon="FileText">
      <AppButton :icon="CalendarRange" to="/invoices/monthly">Fatturazione mensile</AppButton>
      <AppButton variant="primary" :icon="Plus" to="/invoices/new">Nuova fattura</AppButton>
    </PageHeader>

    <div class="page pt-6 pb-28">
      <SummaryStrip :figures="figures" class="mb-5" />

      <div class="mb-3 flex flex-wrap items-center gap-3">
        <select v-model.number="year" class="field field-sm w-auto pr-8" aria-label="Anno">
          <option v-for="option in YEAR_OPTIONS" :key="option.value" :value="option.value">{{ option.label }}</option>
        </select>
        <div class="@max-[56rem]/pane:order-last @max-[56rem]/pane:w-full">
          <SegmentedControl v-model="status" :options="statusOptions" label="Stato" size="sm" />
        </div>
        <div class="relative ml-auto min-w-44 max-w-80 flex-1">
          <Search :size="15" class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-subtle" aria-hidden="true" />
          <input v-model="search" type="search" class="field field-sm pl-8" placeholder="Numero o paziente" aria-label="Cerca fatture" />
        </div>
      </div>

      <AppCard :padded="false" class="overflow-hidden">
        <SkeletonRows v-if="invoicesStore.loading" variant="table" :count="8" label="Caricamento delle fatture" />

        <EmptyState
          v-else-if="visible.length === 0"
          :icon="FileText"
          :bordered="false"
          :title="invoicesStore.invoices.length === 0 ? 'Nessuna fattura in questo periodo' : 'Nessuna fattura corrisponde ai filtri'"
          :description="invoicesStore.invoices.length === 0 ? 'Crea la prima, oppure genera le fatture del mese dalle sedute svolte.' : undefined"
        >
          <AppButton v-if="invoicesStore.invoices.length > 0" @click="clearFilters">Azzera i filtri</AppButton>
          <AppButton v-else variant="primary" :icon="Plus" to="/invoices/new">Nuova fattura</AppButton>
        </EmptyState>

        <table v-else class="data-table text-base">
          <thead>
            <tr>
              <th class="w-12 pl-5 font-normal">
                <input
                  type="checkbox"
                  :checked="allVisibleSelected"
                  :indeterminate="someVisibleSelected"
                  aria-label="Seleziona le fatture di questa pagina"
                  @change="toggleAll"
                />
              </th>
              <th class="w-24 font-medium">Numero</th>
              <th class="w-full font-medium">Paziente</th>
              <th class="col-secondary w-28 font-medium">Emessa</th>
              <th class="col-tertiary w-28 font-medium">Scadenza</th>
              <th class="col-tertiary w-36 font-medium">Pagamento</th>
              <th class="col-compact w-28 font-medium">Stato</th>
              <th class="col-secondary w-40 font-medium">Invio</th>
              <th class="w-32 text-right font-medium">Importo</th>
              <th class="w-24 pr-4"><span class="sr-only">Azioni</span></th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="invoice in rows"
              :key="invoice.id"
              class="h-row cursor-pointer"
              data-row
              :data-selected="selected.has(invoice.id)"
              @click="router.push(`/invoices/${invoice.id}`)"
            >
              <td class="pl-5" @click.stop>
                <input
                  type="checkbox"
                  :checked="selected.has(invoice.id)"
                  :aria-label="`Seleziona la fattura N. ${invoice.invoice_number}`"
                  @change="toggle(invoice.id)"
                />
              </td>
              <td class="tabular whitespace-nowrap">
                <RouterLink :to="`/invoices/${invoice.id}`" class="text-text-muted hover:text-text hover:underline" @click.stop>N. {{ invoice.invoice_number }}</RouterLink><span v-if="year === 0" class="text-text-subtle">/{{ invoice.year }}</span>
                <span class="col-folded text-xs text-text-subtle">{{ formatDate(invoice.issue_date) }}</span>
              </td>
              <td class="max-w-0">
                <span class="flex min-w-0 items-center gap-2.5">
                  <PatientMonogram :name="invoice.client_name" size="sm" />
                  <span class="min-w-0">
                    <span class="block truncate text-text">{{ invoice.client_name }}</span>
                    <span class="col-folded mt-0.5">
                      <span class="flex flex-wrap items-center gap-1.5">
                        <span class="col-compact-folded"><StatusBadge type="invoice" :status="invoice.status" /></span>
                        <InvoiceDeliveryChips :ts-kind="tsKindOf(invoice)" :mail-kind="mailKindOf(invoice)" />
                      </span>
                    </span>
                  </span>
                </span>
              </td>
              <td class="col-secondary tabular text-sm text-text-muted">{{ formatDate(invoice.issue_date) }}</td>
              <td class="col-tertiary tabular text-sm" :class="invoice.status === 'overdue' ? 'font-medium text-danger' : 'text-text-subtle'">{{ invoice.due_date ? formatDate(invoice.due_date) : '—' }}</td>
              <td class="col-tertiary text-sm text-text-muted">{{ PAYMENT_METHOD_LABEL[invoice.payment_method] }}</td>
              <td class="col-compact"><StatusBadge type="invoice" :status="invoice.status" /></td>
              <td class="col-secondary"><InvoiceDeliveryChips :ts-kind="tsKindOf(invoice)" :mail-kind="mailKindOf(invoice)" /></td>
              <td class="tabular text-right font-medium text-text">{{ formatCurrency(invoice.total_due) }}</td>
              <td class="pr-4" @click.stop>
                <div class="row-actions flex justify-end gap-0.5">
                  <AppButton variant="ghost" size="sm" :icon="Pencil" :label="`Modifica la fattura N. ${invoice.invoice_number}`" :to="`/invoices/${invoice.id}/edit`" />
                  <AppButton variant="danger-quiet" size="sm" :icon="Trash2" :label="`Elimina la fattura N. ${invoice.invoice_number}`" @click="toDelete = invoice" />
                </div>
              </td>
            </tr>
          </tbody>
        </table>
        <PaginationBar v-if="!invoicesStore.loading && visible.length > PAGE_SIZES[0]" v-model:page="page" v-model:page-size="pageSize" :page-count="pageCount" :total="visible.length" :page-sizes="PAGE_SIZES" />
      </AppCard>
    </div>

    <!-- Bulk bar: floats above the list while something is selected. -->
    <Teleport to="body">
      <Transition name="rise">
        <div
          v-if="selected.size > 0"
          class="fixed bottom-6 left-[calc(50%+var(--spacing-sidebar)/2)] z-(--z-overlay) flex w-max max-w-[calc(100vw-var(--spacing-sidebar)-3rem)] -translate-x-1/2 flex-wrap items-center justify-center gap-3 rounded-card border border-border bg-surface-raised py-2 pl-4 pr-2 shadow-modal"
          role="region"
          aria-label="Azioni sulle fatture selezionate"
        >
          <span class="whitespace-nowrap text-base font-medium text-text">{{ plural(selected.size, 'selezionata', 'selezionate') }}</span>
          <span class="h-5 w-px bg-border rail:hidden" aria-hidden="true" />
          <span class="whitespace-nowrap text-sm text-text-muted">Segna come</span>
          <SegmentedControl v-model="bulkTarget" :options="BULK_OPTIONS" label="Nuovo stato" size="sm" />
          <AppButton variant="primary" size="sm" @click="bulkConfirmOpen = true">Applica</AppButton>
          <span class="h-5 w-px bg-border rail:hidden" aria-hidden="true" />
          <BulkInvoiceEmail :selection="selection" />
          <AppButton variant="ghost" size="sm" :icon="X" label="Annulla selezione" @click="selected = new Set()" />
        </div>
      </Transition>
    </Teleport>

    <ConfirmDialog
      :open="bulkConfirmOpen"
      title="Cambiare lo stato?"
      :blast-radius="bulkBlastRadius"
      confirm-label="Conferma"
      tone="accent"
      :loading="bulkRunning"
      @confirm="runBulk"
      @cancel="bulkConfirmOpen = false"
    />
    <ConfirmDialog
      :open="toDelete !== null"
      title="Eliminare la fattura?"
      message="L'operazione non si può annullare."
      :blast-radius="toDelete ? `La fattura N. ${toDelete.invoice_number}/${toDelete.year} di ${toDelete.client_name}, ${formatCurrency(toDelete.total_due)}, verrà eliminata definitivamente.` : undefined"
      :loading="deleting"
      @confirm="confirmDelete"
      @cancel="toDelete = null"
    />
  </div>
</template>
