<script setup lang="ts">
/** Footer of a long list: how many rows a page holds, which ones are shown, and the page numbers. */
import { ChevronLeft, ChevronRight } from 'lucide-vue-next'
import { computed } from 'vue'
import { pageNumbers, pageRange } from '@/common/lib/paging'
import AppButton from './AppButton.vue'

const props = defineProps<{ pageCount: number; total: number; pageSizes: readonly number[] }>()
const page = defineModel<number>('page', { required: true })
const pageSize = defineModel<number>('pageSize', { required: true })

const range = computed(() => pageRange(page.value, pageSize.value, props.total))
const numbers = computed(() => pageNumbers(page.value, props.pageCount))
</script>

<template>
  <nav class="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-border px-4 py-2.5" aria-label="Pagine">
    <div class="flex items-center gap-4 text-sm text-text-muted">
      <label class="flex items-center gap-2">
        Righe per pagina
        <select v-model.number="pageSize" class="field field-sm w-auto pr-8">
          <option v-for="size in pageSizes" :key="size" :value="size">{{ size }}</option>
        </select>
      </label>
      <span class="tabular" aria-live="polite">{{ range.from }}–{{ range.to }} di {{ total }}</span>
    </div>
    <div class="flex items-center gap-1">
      <AppButton variant="ghost" size="sm" :icon="ChevronLeft" label="Pagina precedente" :disabled="page <= 1" @click="page -= 1" />
      <template v-for="(number, index) in numbers" :key="number ?? `gap-${index}`">
        <span v-if="number === null" class="px-1 text-sm text-text-subtle" aria-hidden="true">…</span>
        <AppButton
          v-else
          :variant="number === page ? 'secondary' : 'ghost'"
          size="sm"
          class="tabular min-w-8"
          :aria-current="number === page ? 'page' : undefined"
          @click="page = number"
        >{{ number }}</AppButton>
      </template>
      <AppButton variant="ghost" size="sm" :icon="ChevronRight" label="Pagina successiva" :disabled="page >= pageCount" @click="page += 1" />
    </div>
  </nav>
</template>
