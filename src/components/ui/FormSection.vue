<script setup lang="ts">
/**
 * One group of a long form: what it is and why it is asked on the left, the
 * fields on the right. The explanation sits beside the fields, where it is
 * read, rather than in a hint under each one.
 */
defineProps<{ title: string; description?: string }>()
</script>

<template>
  <section class="@container/section border-b border-border py-8 first:pt-2 last:border-b-0">
    <div class="grid grid-cols-1 gap-x-10 gap-y-4 @min-[48rem]/section:grid-cols-[15rem_1fr]">
    <div>
      <h2 class="text-md font-semibold tracking-[-0.005em] text-text">{{ title }}</h2>
      <p v-if="description" class="mt-1 text-sm text-text-muted">{{ description }}</p>
      <slot name="aside" />
    </div>
    <div class="min-w-0">
      <slot />
    </div>
    </div>
  </section>
</template>
