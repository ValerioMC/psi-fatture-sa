<script setup lang="ts">
/**
 * The forfettario ceiling as a meter up to the hard threshold, with the
 * VAT and income tax thresholds marked. The solid fill is where the year stands; a hatched
 * extension shows where the current pace leads by 31 December. The fill carries
 * severity (ink → warn → danger) and the track stays a lighter step of it.
 */
import { computed } from 'vue'
import type { FiscalYearRules } from '@/features/fiscal/model/fiscal'
import { readThreshold, thresholdBasisNote, thresholdSentence } from '@/features/dashboard/lib/forfettario'
import { formatCurrency, formatCurrencyCompact } from '@/common/lib/format'
import { useTweenedNumber } from '@/common/composables/useTweenedNumber'

const props = defineProps<{
  /** Compensi of the year: what the ceiling is measured on. */
  amount: number
  /** Everything invoiced in the year, stamp duty and ENPAP included. */
  totalInvoiced: number
  year: number
  rules: FiscalYearRules
}>()

const shownAmount = useTweenedNumber(() => props.amount)
const vatThreshold = computed(() => props.rules.forfettario_threshold)
const displayThreshold = computed(() =>
  props.rules.forfettario_threshold_on_collected
    ? props.rules.forfettario_income_threshold
    : props.rules.forfettario_threshold,
)
const hardThreshold = computed(() => props.rules.forfettario_hard_threshold)
const reading = computed(() => readThreshold(props.amount, props.year, props.rules))

function share(value: number): number {
  return Math.min(100, Math.max(0, (value / hardThreshold.value) * 100))
}

const fillWidth = computed(() => share(reading.value.amount))
const projectionWidth = computed(() => {
  const projection = reading.value.projection
  if (projection === null) return 0
  return Math.max(0, share(projection) - fillWidth.value)
})

function inThousands(value: number): string {
  return `${Math.round(value / 1000)}k`
}

/** The threshold lines inside the track: VAT always, income tax only when it sits below the exit. */
const markers = computed(() => {
  const { forfettario_threshold_on_collected: onCollected, forfettario_income_threshold: incomeThreshold } = props.rules
  const vatLabel = inThousands(vatThreshold.value)
  const vat = { left: share(vatThreshold.value), label: onCollected ? vatLabel : `soglia ${vatLabel}` }
  if (!onCollected || incomeThreshold >= hardThreshold.value) return [vat]
  return [vat, { left: share(incomeThreshold), label: inThousands(incomeThreshold) }]
})
const hardLabel = computed(() => inThousands(hardThreshold.value))

const TONE = {
  ok: { fill: 'bg-accent', track: 'bg-accent/12', text: 'text-accent' },
  near: { fill: 'bg-warn', track: 'bg-warn/15', text: 'text-warn' },
  over: { fill: 'bg-danger', track: 'bg-danger/15', text: 'text-danger' },
} as const

const tone = computed(() => TONE[reading.value.level])
const basisNote = computed(() => thresholdBasisNote(props.amount, props.totalInvoiced, props.rules))
const sentence = computed(() => thresholdSentence(reading.value, props.rules))

/** Three facts under the meter: what is left, where the pace leads, and the pace itself. */
const facts = computed(() => {
  const { amount, projection } = reading.value
  const monthsElapsed = props.year === new Date().getFullYear() ? new Date().getMonth() + 1 : 12
  return [
    { label: 'Margine', value: formatCurrencyCompact(Math.max(0, displayThreshold.value - amount)) },
    { label: 'Proiezione', value: projection === null ? '—' : formatCurrencyCompact(projection) },
    { label: 'Media mensile', value: formatCurrencyCompact(amount / monthsElapsed) },
  ]
})
</script>

<template>
  <div class="flex flex-col">
    <p class="tabular text-2xl font-semibold tracking-[-0.01em] text-text">
      {{ formatCurrency(shownAmount) }}
      <span class="text-base font-normal text-text-subtle">su {{ formatCurrencyCompact(displayThreshold) }}</span>
    </p>

    <div
      class="relative mt-4 h-2.5"
      role="meter"
      :aria-valuemin="0"
      :aria-valuemax="displayThreshold"
      :aria-valuenow="Math.round(amount)"
      :aria-valuetext="`${formatCurrency(amount)} su ${formatCurrency(displayThreshold)}`"
      aria-label="Compensi rispetto alla soglia del forfettario"
    >
      <div class="absolute inset-0 overflow-hidden rounded-full" :class="tone.track">
        <div class="absolute inset-y-0 left-0 rounded-full transition-[width] duration-(--duration-glide) ease-out-expo" :class="tone.fill" :style="{ width: `${fillWidth}%` }" />
        <div
          v-if="projectionWidth > 0"
          class="projection absolute inset-y-0 transition-[width] duration-(--duration-glide) ease-out-expo"
          :class="tone.text"
          :style="{ left: `calc(${fillWidth}% + 2px)`, width: `calc(${projectionWidth}% - 2px)` }"
        />
      </div>
      <!-- The threshold lines, taller than the track so they read as limits, not segments. -->
      <div v-for="marker in markers" :key="marker.label" class="absolute -top-1 -bottom-1 w-0.5 rounded-full bg-text" :style="{ left: `${marker.left}%` }" aria-hidden="true" />
    </div>
    <div class="relative mt-1.5 h-4 text-2xs text-text-subtle tabular" aria-hidden="true">
      <span class="absolute left-0">0</span>
      <span v-for="marker in markers" :key="marker.label" class="absolute -translate-x-1/2 whitespace-nowrap font-medium text-text-muted" :style="{ left: `${marker.left}%` }">{{ marker.label }}</span>
      <span v-if="rules.forfettario_threshold_on_collected" class="absolute right-0">{{ hardLabel }}</span>
    </div>

    <p class="mt-3 text-sm text-text-muted">{{ sentence }}</p>
    <p v-if="basisNote" class="mt-1.5 text-sm text-text-subtle">{{ basisNote }}</p>

    <div class="mt-auto pt-5">
      <dl class="grid grid-cols-3 divide-x divide-border rounded-control bg-surface-sunken/60 py-2.5 ring-1 ring-inset ring-border">
        <div v-for="fact in facts" :key="fact.label" class="px-3 text-center">
          <dt class="text-2xs text-text-subtle">{{ fact.label }}</dt>
          <dd class="tabular mt-0.5 text-md font-semibold text-text">{{ fact.value }}</dd>
        </div>
      </dl>
    </div>
  </div>
</template>

<style scoped>
/* The projection is not data yet: the same hue, hatched at 45°, never solid. */
.projection {
  background-image: repeating-linear-gradient(
    -45deg,
    color-mix(in srgb, currentColor 45%, transparent) 0 2px,
    transparent 2px 5px
  );
}
</style>
