<script setup lang="ts">
/**
 * The figures that sum up a list, in one sheet divided by hairlines, so the list
 * itself starts in the first screen. Two columns in a narrow pane, one row once
 * the pane is wide enough for the largest figure. The hint turns to the figure's
 * tone only when the tone says what happened (late, rejected), never to decorate.
 */
import type { Tone } from '@/common/lib/labels'
import type { SummaryFigure } from './types'

defineProps<{ figures: SummaryFigure[] }>()

const HINT_CLASS: Record<Tone, string> = {
  neutral: 'text-text-subtle',
  accent: 'text-text-subtle',
  safe: 'font-medium text-safe',
  warn: 'font-medium text-warn',
  danger: 'font-medium text-danger',
}
</script>

<template>
  <dl class="summary-strip sheet" :style="{ '--figures': figures.length }">
    <div v-for="figure in figures" :key="figure.label" class="summary-figure min-w-0 px-5 py-3.5">
      <dt class="label-quiet truncate">{{ figure.label }}</dt>
      <dd class="tabular mt-0.5 truncate text-2xl font-semibold tracking-[-0.02em] text-text" aria-live="polite">{{ figure.value }}</dd>
      <dd v-if="figure.hint" class="mt-0.5 line-clamp-2 text-xs" :class="HINT_CLASS[figure.tone ?? 'neutral']">{{ figure.hint }}</dd>
    </div>
  </dl>
</template>

<style scoped>
/* The grid's 1px gap shows the sheet's own border colour between figures, whichever way they wrap. */
.summary-strip {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1px;
  overflow: hidden;
  background: var(--border);
}
.summary-figure {
  background: var(--surface-raised);
  box-shadow: var(--sheet-highlight);
}
.summary-strip > :last-child:nth-child(odd) { grid-column: 1 / -1; }

@container pane (min-width: 44rem) {
  .summary-strip { grid-template-columns: repeat(var(--figures), minmax(0, 1fr)); }
  .summary-strip > :last-child:nth-child(odd) { grid-column: auto; }
}
</style>
