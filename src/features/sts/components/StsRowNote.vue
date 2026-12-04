<script setup lang="ts">
/** What a pending row says about itself: what blocks it, that the patient opposed, or how it ended before. */
import { ShieldOff, TriangleAlert } from 'lucide-vue-next'
import type { TsMarkKind } from '@/features/sts/lib/sts'
import AppBadge from '@/components/ui/AppBadge.vue'

defineProps<{ blocker: string | null; opposed: boolean; mark: TsMarkKind }>()
</script>

<template>
  <span v-if="blocker" class="inline-flex items-center gap-1.5 text-xs text-danger">
    <TriangleAlert :size="13" aria-hidden="true" />{{ blocker }}
  </span>
  <AppBadge v-else-if="opposed" tone="neutral">
    <ShieldOff :size="11" class="mr-1 inline" aria-hidden="true" />Opposizione: senza CF
  </AppBadge>
  <span v-else-if="mark === 'rejected'" class="text-xs text-danger">Scartata in precedenza</span>
  <span v-else-if="mark === 'cancelled'" class="text-xs text-text-subtle">Annullata in precedenza</span>
</template>
