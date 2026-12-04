<script setup lang="ts">
/**
 * The patient register. Filtering is local and instant: the whole list is
 * already in memory, and a register of a few hundred names needs no round trip.
 */
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { Building2, Pencil, Search, ShieldCheck, Trash2, UserPlus, Users } from 'lucide-vue-next'
import { useClientsStore } from '@/features/client/store/clients'
import { useToastStore } from '@/common/store/toast'
import type { Client } from '@/features/client/model/client'
import PageHeader from '@/components/ui/PageHeader.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppCard from '@/components/ui/AppCard.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import SummaryStrip from '@/components/ui/SummaryStrip.vue'
import SegmentedControl from '@/components/ui/SegmentedControl.vue'
import PatientsInCare from '@/features/invoice/components/PatientsInCare.vue'
import SkeletonRows from '@/components/ui/SkeletonRows.vue'
import PatientMonogram from '@/components/ui/PatientMonogram.vue'
import AppBadge from '@/components/ui/AppBadge.vue'
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue'
import { ageOn, clientDisplayName } from '@/features/client/lib/client'
import { plural } from '@/common/lib/labels'
import { searchKey } from '@/common/lib/search'
import { missingFields, registerFigures, type MissingField } from '@/features/client/lib/patientRegister'
import type { SegmentOption } from '@/components/ui/types'

const router = useRouter()
const clientsStore = useClientsStore()
const toast = useToastStore()

type Scope = 'all' | 'incomplete'

const search = ref('')
const scope = ref<Scope>('all')
const toDelete = ref<Client | null>(null)
const deleting = ref(false)

onMounted(async () => {
  await clientsStore.fetchClients()
  if (clientsStore.error) toast.notifyError(clientsStore.error, 'Caricamento non riuscito')
})

const patientIds = computed(() => clientsStore.clients.map((client) => client.id))
const gapsById = computed(() => new Map<number, MissingField[]>(clientsStore.clients.map((client) => [client.id, missingFields(client)])))
const gapsOf = (client: Client): MissingField[] => gapsById.value.get(client.id) ?? []

const sorted = computed(() =>
  [...clientsStore.clients].sort((a, b) => clientDisplayName(a).localeCompare(clientDisplayName(b), 'it')),
)

const incompleteCount = computed(() => clientsStore.clients.filter((client) => gapsOf(client).length > 0).length)
const scopeOptions = computed<SegmentOption<Scope>[]>(() => [
  { value: 'all', label: 'Tutti', count: clientsStore.clients.length },
  { value: 'incomplete', label: 'Da completare', count: incompleteCount.value },
])

const visible = computed(() => {
  const needle = searchKey(search.value.trim())
  const pool = scope.value === 'incomplete' ? sorted.value.filter((client) => gapsOf(client).length > 0) : sorted.value
  if (needle === '') return pool
  return pool.filter((client) =>
    searchKey(`${clientDisplayName(client)} ${client.fiscal_code} ${client.city} ${client.email ?? ''}`).includes(needle),
  )
})

function clearFilters(): void {
  search.value = ''
  scope.value = 'all'
}

function describe(client: Client): string {
  if (client.client_type === 'azienda') return 'Azienda o ente'
  const age = ageOn(client.birth_date)
  return age === null ? 'Persona fisica' : `${age} anni`
}

async function confirmDelete(): Promise<void> {
  const client = toDelete.value
  if (client === null) return
  deleting.value = true
  try {
    await clientsStore.removeClient(client.id)
    toast.notify(`${clientDisplayName(client)} eliminato dall'anagrafica`)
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
    <PageHeader title="Pazienti" :icon="Users">
      <AppButton variant="primary" :icon="UserPlus" to="/clients/new">Nuovo paziente</AppButton>
    </PageHeader>

    <div class="page pt-6 pb-12">
      <PatientsInCare v-if="clientsStore.clients.length > 0" v-slot="{ inCare, windowDays }" :patient-ids="patientIds">
        <SummaryStrip :figures="registerFigures(clientsStore.clients, inCare, windowDays)" class="settle mb-5" />
      </PatientsInCare>

      <div v-if="clientsStore.clients.length > 0" class="settle mb-3 flex flex-wrap items-center gap-3" style="--settle: 1">
        <SegmentedControl v-model="scope" :options="scopeOptions" label="Mostra" size="sm" />
        <span v-if="search || scope === 'incomplete'" class="text-sm text-text-subtle" role="status">{{ plural(visible.length, 'risultato', 'risultati') }}</span>
        <div class="relative ml-auto min-w-44 max-w-80 flex-1">
          <Search :size="15" class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-subtle" aria-hidden="true" />
          <input v-model="search" type="search" class="field field-sm pl-8" placeholder="Nome, codice fiscale, città" aria-label="Cerca pazienti" />
        </div>
      </div>

      <AppCard :padded="false" class="settle overflow-hidden" style="--settle: 2">
        <SkeletonRows v-if="clientsStore.loading" variant="table" :count="8" label="Caricamento dei pazienti" />

        <EmptyState
          v-else-if="clientsStore.clients.length === 0"
          :icon="Users"
          :bordered="false"
          title="Ancora nessun paziente"
          description="Aggiungi il primo: servono nome, codice fiscale e indirizzo per poterlo fatturare."
        >
          <AppButton variant="primary" :icon="UserPlus" to="/clients/new">Nuovo paziente</AppButton>
        </EmptyState>

        <EmptyState v-else-if="visible.length === 0" :icon="Search" :bordered="false" :title="search ? `Nessun paziente per “${search}”` : 'Nessuna anagrafica da completare'">
          <AppButton @click="clearFilters">{{ search ? 'Azzera i filtri' : 'Mostra tutti' }}</AppButton>
        </EmptyState>

        <table v-else class="data-table text-base">
          <thead>
            <tr>
              <th class="w-full pl-5 font-medium">Paziente</th>
              <th class="w-44 font-medium">Codice fiscale</th>
              <th class="col-secondary font-medium">Contatti</th>
              <th class="col-tertiary font-medium">Indirizzo</th>
              <th class="col-tertiary w-36 font-medium">Città</th>
              <th class="col-tertiary w-36 font-medium">Sistema TS</th>
              <th class="w-24 pr-4"><span class="sr-only">Azioni</span></th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="client in visible"
              :key="client.id"
              class="h-14 cursor-pointer"
              data-row
              @click="router.push(`/clients/${client.id}/edit`)"
            >
              <td class="max-w-0 pl-5">
                <span class="flex min-w-0 items-center gap-3">
                  <PatientMonogram :name="clientDisplayName(client)" class="shrink-0" />
                  <span class="min-w-0">
                    <span class="flex items-center gap-1.5">
                      <RouterLink :to="`/clients/${client.id}/edit`" class="truncate font-medium text-text hover:underline" @click.stop>{{ clientDisplayName(client) }}</RouterLink>
                      <ShieldCheck
                        v-if="client.sts_authorization"
                        :size="14"
                        :stroke-width="1.9"
                        class="shrink-0 text-safe"
                        aria-label="Consenso al Sistema Tessera Sanitaria"
                      />
                    </span>
                    <span class="flex min-w-0 items-center gap-1 text-xs text-text-subtle">
                      <Building2 v-if="client.client_type === 'azienda'" :size="11" class="shrink-0" aria-hidden="true" />
                      <span class="truncate">{{ describe(client) }}<span v-if="gapsOf(client).length > 0" class="text-warn"> · manca {{ gapsOf(client).join(', ') }}</span></span>
                    </span>
                  </span>
                </span>
              </td>
              <td>
                <span class="block font-mono text-sm tracking-[0.02em] text-text-muted">{{ client.fiscal_code || '—' }}</span>
                <span class="col-folded max-w-[11rem] truncate text-xs text-text-subtle">{{ client.email || client.phone }}</span>
              </td>
              <td class="col-secondary">
                <span class="block max-w-[13rem] truncate text-sm text-text-muted" :title="client.email">{{ client.email || '—' }}</span>
                <span class="tabular block text-xs text-text-subtle">{{ client.phone }}</span>
              </td>
              <td class="col-tertiary text-sm text-text-muted"><span class="block max-w-[13rem] truncate" :title="client.address">{{ client.address || '—' }}</span></td>
              <td class="col-tertiary text-sm text-text-muted">
                <span class="block max-w-[9rem] truncate">{{ client.city || '—' }}<span v-if="client.province" class="text-text-subtle"> ({{ client.province }})</span></span>
              </td>
              <td class="col-tertiary">
                <AppBadge v-if="client.sts_authorization" tone="safe" dot>Autorizza</AppBadge>
                <AppBadge v-else tone="neutral" dot>Non autorizza</AppBadge>
              </td>
              <td class="pr-4" @click.stop>
                <div class="row-actions flex justify-end gap-0.5">
                  <AppButton variant="ghost" size="sm" :icon="Pencil" :label="`Modifica ${clientDisplayName(client)}`" :to="`/clients/${client.id}/edit`" />
                  <AppButton variant="danger-quiet" size="sm" :icon="Trash2" :label="`Elimina ${clientDisplayName(client)}`" @click="toDelete = client" />
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </AppCard>
    </div>

    <ConfirmDialog
      :open="toDelete !== null"
      title="Eliminare il paziente?"
      message="L'operazione non si può annullare."
      :blast-radius="toDelete ? `${clientDisplayName(toDelete)} verrà tolto dall'anagrafica. Se ha fatture o appuntamenti, l'eliminazione verrà rifiutata per non lasciarli senza intestatario.` : undefined"
      :loading="deleting"
      @confirm="confirmDelete"
      @cancel="toDelete = null"
    />
  </div>
</template>
