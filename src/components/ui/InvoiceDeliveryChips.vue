<script setup lang="ts">
/** The Sistema TS and email chips of an invoice. A channel that does not apply (`null`) leaves no chip. */
import type { MailMarkKind } from '@/features/email/lib/email'
import { describeMailMark, mailDeliveryState } from '@/features/email/lib/email'
import type { TsMarkKind } from '@/features/sts/lib/sts'
import { describeTsMark, tsDeliveryState } from '@/features/sts/lib/sts'
import DeliveryChip from './DeliveryChip.vue'

defineProps<{ tsKind: TsMarkKind | null; mailKind: MailMarkKind | null }>()
</script>

<template>
  <span class="inline-flex items-center gap-1.5">
    <DeliveryChip v-if="tsKind !== null" label="TS" :state="tsDeliveryState(tsKind)" :description="describeTsMark(tsKind)" />
    <DeliveryChip v-if="mailKind !== null" label="Email" :state="mailDeliveryState(mailKind)" :description="describeMailMark(mailKind)" />
  </span>
</template>
