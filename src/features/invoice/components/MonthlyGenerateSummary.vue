<script setup lang="ts">
/**
 * What the month's invoicing will produce and the button that does it. In the side card it sits under
 * the options; in a pane too narrow for a side column it is a bar that stays at the window's bottom.
 */
import { Sparkles } from 'lucide-vue-next'
import AppButton from '@/components/ui/AppButton.vue'
import { formatCurrency } from '@/common/lib/format'
import { plural } from '@/common/lib/labels'

defineProps<{ variant: 'card' | 'bar'; invoices: number; sessions: number; due: number }>()
defineEmits<{ generate: [] }>()
</script>

<template>
  <div :class="variant === 'card' ? 'space-y-5 border-t border-border pt-4' : 'flex items-center justify-between gap-4'">
    <div class="min-w-0">
      <p class="label-quiet truncate">{{ plural(invoices, 'fattura', 'fatture') }} · {{ plural(sessions, 'seduta', 'sedute') }}</p>
      <p class="tabular font-semibold leading-tight tracking-[-0.02em] text-text" :class="variant === 'card' ? 'mt-0.5 text-[2rem]' : 'text-2xl'">{{ formatCurrency(due) }}</p>
      <p v-if="variant === 'card'" class="text-xs text-text-subtle">Stima, calcolata con ENPAP e bollo</p>
    </div>
    <AppButton variant="primary" :block="variant === 'card'" :icon="Sparkles" :disabled="invoices === 0" @click="$emit('generate')">
      Genera {{ plural(invoices, 'fattura', 'fatture') }}
    </AppButton>
  </div>
</template>
