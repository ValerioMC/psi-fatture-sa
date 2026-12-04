<script setup lang="ts">
/**
 * One delivery channel of an invoice as a labelled chip: filled with a check when done,
 * warm while waiting, red when it failed, quiet with a dash when not started. The label
 * names the channel, so the state never rests on colour or shape alone.
 */
import { Check, CircleAlert, Clock, Minus } from 'lucide-vue-next'
import type { Component } from 'vue'
import type { DeliveryState } from './types'

defineProps<{ label: string; state: DeliveryState; description: string }>()

const STATE_CLASS: Record<DeliveryState, string> = {
  done: 'bg-safe-soft text-safe ring-safe-line',
  waiting: 'bg-warn-soft text-warn ring-warn-line',
  failed: 'bg-danger-soft text-danger ring-danger-line',
  none: 'text-text-subtle ring-border',
}

const STATE_ICON: Record<DeliveryState, Component> = {
  done: Check,
  waiting: Clock,
  failed: CircleAlert,
  none: Minus,
}
</script>

<template>
  <span
    class="inline-flex h-5 items-center gap-1 rounded-full px-1.5 text-xs font-medium ring-1 ring-inset whitespace-nowrap"
    :class="STATE_CLASS[state]"
    :title="description"
    role="img"
    :aria-label="`${label}: ${description}`"
  >
    <component :is="STATE_ICON[state]" :size="12" :stroke-width="2.25" aria-hidden="true" />
    {{ label }}
  </span>
</template>
