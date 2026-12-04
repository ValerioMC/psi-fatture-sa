<script setup lang="ts">
/**
 * Paid invoices of the year the Sistema TS does not hold yet. Each row says
 * in advance what will go out: the amount, whether the patient opposed, and
 * whether a missing codice fiscale will stop it.
 */
import { computed, ref, watch } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { CircleCheck, Send, X } from 'lucide-vue-next'
import type { Client } from '@/features/client/model/client'
import type { Invoice } from '@/features/invoice/model/invoice'
import { useStsStore } from '@/features/sts/store/sts'
import AppButton from '@/components/ui/AppButton.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import StsRowNote from '@/features/sts/components/StsRowNote.vue'
import type { TsMarkKind } from '@/features/sts/lib/sts'
import { formatCurrency, formatDate } from '@/common/lib/format'
import { plural } from '@/common/lib/labels'
import { useRowFold } from '@/common/composables/useRowFold'

const props = defineProps<{
  invoices: readonly Invoice[]
  clients: ReadonlyMap<number, Client>
  sending: boolean
}>()

const emit = defineEmits<{ send: [invoiceIds: number[]] }>()

const router = useRouter()
const sts = useStsStore()
const selected = ref(new Set<number>())

watch(() => props.invoices, () => { selected.value = new Set() })

interface Readiness {
  opposed: boolean
  blocker: string | null
}

function readiness(invoice: Invoice): Readiness {
  const client = props.clients.get(invoice.client_id)
  if (!client) return { opposed: false, blocker: null }
  if (client.client_type !== 'persona_fisica') return { opposed: false, blocker: 'Intestata a un’azienda' }
  if (!client.sts_authorization) return { opposed: true, blocker: null }
  return { opposed: false, blocker: client.fiscal_code.trim().length === 16 ? null : 'Manca il codice fiscale' }
}

const rows = computed(() => props.invoices.map((invoice) => ({ invoice, readiness: readiness(invoice), mark: sts.stateOf(invoice.id).kind })))
const sendable = computed(() => rows.value.filter((row) => row.readiness.blocker === null).map((row) => row.invoice.id))
const allSelected = computed(() => sendable.value.length > 0 && sendable.value.every((id) => selected.value.has(id)))
const someSelected = computed(() => selected.value.size > 0 && !allSelected.value)
const selectedTotal = computed(() =>
  props.invoices.filter((invoice) => selected.value.has(invoice.id)).reduce((sum, invoice) => sum + invoice.total_gross, 0),
)

function paidOn(invoice: Invoice): string {
  return invoice.paid_date ? formatDate(invoice.paid_date) : '—'
}

const SENT_KINDS: readonly TsMarkKind[] = ['queued', 'sending', 'accepted']

/** A row that left because its invoice was sent folds away; one that left because the year changed does not. */
function foldRowAway(row: HTMLElement): boolean {
  return SENT_KINDS.includes(sts.stateOf(Number(row.dataset.invoiceId)).kind)
}

const foldRow = useRowFold(foldRowAway)

function toggle(id: number): void {
  const next = new Set(selected.value)
  if (next.has(id)) next.delete(id)
  else next.add(id)
  selected.value = next
}

function toggleAll(): void {
  selected.value = allSelected.value ? new Set() : new Set(sendable.value)
}

function sendSelected(): void {
  emit('send', [...selected.value])
}
</script>

<template>
  <EmptyState
    v-if="rows.length === 0"
    :icon="CircleCheck"
    :bordered="false"
    title="Niente da trasmettere"
    description="Ogni fattura pagata di quest’anno è già sul Sistema TS o in coda."
  />

  <table v-else class="data-table text-base">
    <thead>
      <tr>
        <th class="w-12 pl-5 font-normal">
          <input type="checkbox" :checked="allSelected" :indeterminate="someSelected" :disabled="sendable.length === 0" aria-label="Seleziona tutte le fatture trasmissibili" @change="toggleAll" />
        </th>
        <th class="w-28 font-medium">Numero</th>
        <th class="font-medium">Paziente</th>
        <th class="col-secondary w-28 font-medium">Pagata il</th>
        <th class="w-32 text-right font-medium">Spesa sanitaria</th>
        <th class="col-secondary w-56 pr-5 font-medium">Note</th>
      </tr>
    </thead>
    <TransitionGroup tag="tbody" :css="false" @leave="foldRow">
      <tr
        v-for="{ invoice, readiness: ready, mark } in rows"
        :key="invoice.id"
        class="h-row cursor-pointer"
        data-row
        :data-invoice-id="invoice.id"
        :data-selected="selected.has(invoice.id)"
        @click="router.push(`/invoices/${invoice.id}`)"
      >
        <td class="pl-5" @click.stop>
          <input
            type="checkbox"
            :checked="selected.has(invoice.id)"
            :disabled="ready.blocker !== null"
            :aria-label="`Seleziona la fattura N. ${invoice.invoice_number}`"
            @change="toggle(invoice.id)"
          />
        </td>
        <td class="tabular whitespace-nowrap">
          <RouterLink :to="`/invoices/${invoice.id}`" class="rounded-sm text-text-muted hover:text-text hover:underline focus-ring" @click.stop>N. {{ invoice.invoice_number }}</RouterLink>
          <span class="col-folded text-xs text-text-subtle">{{ paidOn(invoice) }}</span>
        </td>
        <td class="max-w-0">
          <span class="block truncate text-text">{{ invoice.client_name }}</span>
          <span class="col-folded mt-0.5"><StsRowNote :blocker="ready.blocker" :opposed="ready.opposed" :mark="mark" /></span>
        </td>
        <td class="col-secondary tabular text-sm text-text-muted">{{ paidOn(invoice) }}</td>
        <td class="tabular text-right font-medium text-text">{{ formatCurrency(invoice.total_gross) }}</td>
        <td class="col-secondary pr-5"><StsRowNote :blocker="ready.blocker" :opposed="ready.opposed" :mark="mark" /></td>
      </tr>
    </TransitionGroup>
  </table>

  <Teleport to="body">
    <Transition name="rise">
      <div
        v-if="selected.size > 0"
        class="fixed bottom-6 left-[calc(50%+var(--spacing-sidebar)/2)] z-(--z-overlay) flex w-max max-w-[calc(100vw-var(--spacing-sidebar)-3rem)] -translate-x-1/2 flex-wrap items-center justify-center gap-3 rounded-card border border-border bg-surface-raised py-2 pl-4 pr-2 shadow-modal"
        role="region"
        aria-label="Trasmissione delle fatture selezionate"
      >
        <span class="whitespace-nowrap text-base font-medium text-text">{{ plural(selected.size, 'fattura', 'fatture') }}</span>
        <span class="tabular whitespace-nowrap text-sm text-text-muted">{{ formatCurrency(selectedTotal) }}</span>
        <span class="h-5 w-px bg-border" aria-hidden="true" />
        <AppButton variant="primary" size="sm" :icon="Send" :loading="sending" @click="sendSelected">Trasmetti al Sistema TS</AppButton>
        <AppButton variant="ghost" size="sm" :icon="X" label="Annulla selezione" @click="selected = new Set()" />
      </div>
    </Transition>
  </Teleport>
</template>
