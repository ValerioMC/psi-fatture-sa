<script setup lang="ts">
/**
 * The price list. A service is switched on or off right in its row: an
 * inactive service stays on old invoices but is no longer offered in new ones.
 */
import { computed, onMounted, reactive, ref } from 'vue'
import { ClipboardList, Pencil, Plus, Trash2 } from 'lucide-vue-next'
import { useServicesStore } from '@/features/service/store/services'
import { useToastStore } from '@/common/store/toast'
import type { CreateServiceInput, Service } from '@/features/service/model/service'
import PageHeader from '@/components/ui/PageHeader.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppCard from '@/components/ui/AppCard.vue'
import AppDialog from '@/components/ui/AppDialog.vue'
import FormField from '@/components/ui/FormField.vue'
import SegmentedControl from '@/components/ui/SegmentedControl.vue'
import ToggleSwitch from '@/components/ui/ToggleSwitch.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import SummaryStrip from '@/components/ui/SummaryStrip.vue'
import SkeletonRows from '@/components/ui/SkeletonRows.vue'
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue'
import type { SegmentOption } from '@/components/ui/types'
import { formatCurrency } from '@/common/lib/format'
import { plural } from '@/common/lib/labels'
import { priceBounds, priceListFigures, priceShare, vatLabel } from '@/features/service/lib/priceList'
import { validateServiceForm } from '@/features/service/lib/serviceForm'

const servicesStore = useServicesStore()
const toast = useToastStore()

type Filter = 'active' | 'all'
const filter = ref<Filter>('active')

onMounted(async () => {
  await servicesStore.fetchServices(false)
  if (servicesStore.error) toast.notifyError(servicesStore.error, 'Caricamento non riuscito')
})

const activeCount = computed(() => servicesStore.services.filter((service) => service.is_active).length)
const FILTERS = computed<SegmentOption<Filter>[]>(() => [
  { value: 'active', label: 'Attive', count: activeCount.value },
  { value: 'all', label: 'Tutte', count: servicesStore.services.length },
])

const figures = computed(() => priceListFigures(servicesStore.services))
const bounds = computed(() => priceBounds(servicesStore.services))

const visible = computed(() =>
  [...servicesStore.services]
    .filter((service) => filter.value === 'all' || service.is_active)
    .sort((a, b) => Number(b.is_active) - Number(a.is_active) || a.name.localeCompare(b.name, 'it')),
)

// ─── Inline activation ──────────────────────────────────────────────────────

const toggling = ref<Set<number>>(new Set())

async function setActive(service: Service, isActive: boolean): Promise<void> {
  toggling.value = new Set(toggling.value).add(service.id)
  try {
    await servicesStore.editService({ ...service, is_active: isActive })
    toast.notify(isActive ? `“${service.name}” di nuovo disponibile` : `“${service.name}” archiviata`)
  } catch (error) {
    toast.notifyError(error, 'Aggiornamento non riuscito')
  } finally {
    const next = new Set(toggling.value)
    next.delete(service.id)
    toggling.value = next
  }
}

// ─── Create and edit ────────────────────────────────────────────────────────

const dialogOpen = ref(false)
const editing = ref<Service | null>(null)
const saving = ref(false)
const attempted = ref(false)
const form = reactive<CreateServiceInput>({ name: '', description: '', default_price: 0, vat_rate: 0, is_active: true })
const errors = computed(() => (attempted.value ? validateServiceForm(form) : {}))

function openCreate(): void {
  editing.value = null
  Object.assign(form, { name: '', description: '', default_price: 0, vat_rate: 0, is_active: true })
  attempted.value = false
  dialogOpen.value = true
}

function openEdit(service: Service): void {
  editing.value = service
  Object.assign(form, {
    name: service.name,
    description: service.description,
    default_price: service.default_price,
    vat_rate: service.vat_rate,
    is_active: service.is_active,
  })
  attempted.value = false
  dialogOpen.value = true
}

async function save(): Promise<void> {
  attempted.value = true
  if (Object.keys(validateServiceForm(form)).length > 0) return
  saving.value = true
  try {
    if (editing.value) await servicesStore.editService({ id: editing.value.id, ...form })
    else await servicesStore.addService({ ...form })
    toast.notify(editing.value ? 'Prestazione aggiornata' : 'Prestazione aggiunta')
    dialogOpen.value = false
  } catch (error) {
    toast.notifyError(error, 'Salvataggio non riuscito')
  } finally {
    saving.value = false
  }
}

// ─── Delete ─────────────────────────────────────────────────────────────────

const toDelete = ref<Service | null>(null)
const deleting = ref(false)

async function confirmDelete(): Promise<void> {
  const service = toDelete.value
  if (service === null) return
  deleting.value = true
  try {
    await servicesStore.removeService(service.id)
    toast.notify(`“${service.name}” eliminata`)
    toDelete.value = null
  } catch (error) {
    toast.notifyError(error, 'Eliminazione non riuscita')
  } finally {
    deleting.value = false
  }
}
</script>

<template>
  <div>
    <PageHeader title="Prestazioni" subtitle="Il tuo listino: nome, tariffa e IVA proposti quando scrivi una fattura." :icon="ClipboardList">
      <AppButton variant="primary" :icon="Plus" @click="openCreate">Nuova prestazione</AppButton>
    </PageHeader>

    <div class="page pt-6 pb-12">
      <SummaryStrip v-if="servicesStore.services.length > 0" :figures="figures" class="settle mb-5" />

      <div class="settle mb-3" style="--settle: 1">
        <SegmentedControl v-model="filter" :options="FILTERS" label="Mostra" size="sm" />
      </div>

      <AppCard :padded="false" class="settle overflow-hidden" style="--settle: 2">
        <SkeletonRows v-if="servicesStore.loading" variant="list" :count="6" label="Caricamento delle prestazioni" />

        <EmptyState
          v-else-if="visible.length === 0"
          :icon="ClipboardList"
          :bordered="false"
          :title="servicesStore.services.length === 0 ? 'Il listino è vuoto' : 'Nessuna prestazione attiva'"
          description="Aggiungi le prestazioni che offri: le ritroverai già compilate in fattura e in agenda."
        >
          <AppButton variant="primary" :icon="Plus" @click="openCreate">Nuova prestazione</AppButton>
        </EmptyState>

        <table v-else class="data-table text-base">
          <thead>
            <tr>
              <th class="w-full pl-5 font-medium">Prestazione</th>
              <th class="col-secondary w-28 font-medium">IVA</th>
              <th class="col-tertiary w-56 font-medium">Nel listino</th>
              <th class="w-32 pr-8 text-right font-medium">Tariffa</th>
              <th class="w-24 font-medium">Attiva</th>
              <th class="w-24 pr-4"><span class="sr-only">Azioni</span></th>
            </tr>
          </thead>
          <TransitionGroup tag="tbody" name="list">
            <tr
              v-for="service in visible"
              :key="service.id"
              class="h-14 cursor-pointer"
              data-row
              @click="openEdit(service)"
            >
              <td class="max-w-0 pl-5">
                <span class="flex items-center gap-3">
                  <span class="icon-chip icon-chip-sm shrink-0" :style="{ '--chip': service.is_active ? 'var(--accent)' : 'var(--text-subtle)' }" aria-hidden="true">
                    <ClipboardList :size="13" :stroke-width="1.9" />
                  </span>
                  <span class="min-w-0">
                    <button type="button" class="block max-w-full truncate text-left font-medium hover:underline" :class="service.is_active ? 'text-text' : 'text-text-subtle'" :title="service.name" @click.stop="openEdit(service)">{{ service.name }}</button>
                    <span v-if="service.description" class="block truncate text-xs text-text-subtle" :title="service.description">{{ service.description }}</span>
                    <span v-if="service.vat_rate > 0" class="col-folded text-xs text-text-subtle">{{ vatLabel(service.vat_rate) }}</span>
                  </span>
                </span>
              </td>
              <td class="col-secondary text-sm text-text-muted">{{ service.vat_rate > 0 ? `${service.vat_rate}%` : 'Esente' }}</td>
              <td class="col-tertiary w-56 pr-6" aria-hidden="true">
                <span class="block h-1.5 overflow-hidden rounded-full bg-surface-sunken">
                  <span
                    class="block h-full rounded-full transition-[width] duration-500 ease-out-expo"
                    :class="service.is_active ? 'bg-accent' : 'bg-border-strong'"
                    :style="{ width: `${priceShare(service.default_price, bounds)}%` }"
                  />
                </span>
              </td>
              <td class="tabular whitespace-nowrap pr-8 text-right font-medium" :class="service.is_active ? 'text-text' : 'text-text-subtle'">{{ formatCurrency(service.default_price) }}</td>
              <td @click.stop>
                <ToggleSwitch
                  :model-value="service.is_active"
                  compact
                  :label="`${service.name} attiva`"
                  :disabled="toggling.has(service.id)"
                  @update:model-value="setActive(service, $event)"
                />
              </td>
              <td class="pr-4" @click.stop>
                <div class="row-actions flex justify-end gap-0.5">
                  <AppButton variant="ghost" size="sm" :icon="Pencil" :label="`Modifica ${service.name}`" @click="openEdit(service)" />
                  <AppButton variant="danger-quiet" size="sm" :icon="Trash2" :label="`Elimina ${service.name}`" @click="toDelete = service" />
                </div>
              </td>
            </tr>
          </TransitionGroup>
        </table>
      </AppCard>
      <p v-if="!servicesStore.loading && servicesStore.services.length > 0" class="mt-3 px-1 text-xs text-text-subtle">
        {{ plural(servicesStore.services.length - activeCount, 'prestazione archiviata', 'prestazioni archiviate') }}: restano nelle fatture passate, non vengono più proposte.
      </p>
    </div>

    <AppDialog
      :open="dialogOpen"
      :title="editing ? 'Modifica prestazione' : 'Nuova prestazione'"
      @close="dialogOpen = false"
    >
      <form id="service-form" class="space-y-5" novalidate @submit.prevent="save">
        <FormField v-slot="{ id, invalid, describedBy }" label="Nome" required :error="errors.name">
          <input :id="id" v-model="form.name" type="text" class="field" placeholder="Es. Psicoterapia individuale" data-autofocus :aria-invalid="invalid" :aria-describedby="describedBy" />
        </FormField>
        <FormField v-slot="{ id }" label="Descrizione" optional>
          <input :id="id" v-model="form.description" type="text" class="field" placeholder="Es. Seduta di 50 minuti" />
        </FormField>
        <div class="grid grid-cols-2 gap-4">
          <FormField v-slot="{ id, invalid, describedBy }" label="Tariffa" required :error="errors.default_price">
            <div class="relative">
              <input :id="id" v-model.number="form.default_price" type="number" min="0" step="0.01" class="field tabular pr-8 text-right" :aria-invalid="invalid" :aria-describedby="describedBy" />
              <span class="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-text-subtle">€</span>
            </div>
          </FormField>
          <FormField v-slot="{ id, invalid, describedBy }" label="IVA" required hint="0% per le prestazioni sanitarie esenti." :error="errors.vat_rate">
            <div class="relative">
              <input :id="id" v-model.number="form.vat_rate" type="number" min="0" max="100" step="1" class="field tabular pr-8 text-right" :aria-invalid="invalid" :aria-describedby="describedBy" />
              <span class="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-text-subtle">%</span>
            </div>
          </FormField>
        </div>
        <ToggleSwitch v-model="form.is_active" label="Attiva" description="Proposta quando scrivi fatture e appuntamenti." />
      </form>
      <template #footer>
        <div class="flex-1" />
        <AppButton variant="ghost" @click="dialogOpen = false">Annulla</AppButton>
        <AppButton variant="primary" type="submit" form="service-form" :loading="saving">{{ editing ? 'Salva' : 'Aggiungi' }}</AppButton>
      </template>
    </AppDialog>

    <ConfirmDialog
      :open="toDelete !== null"
      title="Eliminare la prestazione?"
      :message="toDelete ? `Se vuoi solo smettere di proporla, spegnila: resta nello storico.` : undefined"
      :blast-radius="toDelete ? `“${toDelete.name}” sparirà dal listino. Le fatture che la contengono restano intatte, con la loro descrizione.` : undefined"
      :loading="deleting"
      @confirm="confirmDelete"
      @cancel="toDelete = null"
    />
  </div>
</template>
