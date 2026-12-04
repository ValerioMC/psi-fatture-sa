<script setup lang="ts">
/** A sheet on the desk: resting cards sit just off the canvas, with a lit top edge. */
withDefaults(
  defineProps<{
    as?: string
    padded?: boolean
  }>(),
  { as: 'section', padded: true },
)
</script>

<template>
  <component :is="as" class="sheet" :class="padded ? 'p-5' : ''">
    <slot />
  </component>
</template>
