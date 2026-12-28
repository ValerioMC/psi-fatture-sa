<script setup lang="ts">
/** How invoices are made: tax regime, numbering and what the printed page shows. */
import AppCard from '@/components/ui/AppCard.vue'
import OrdinaryVatSetting from '@/features/dashboard/components/OrdinaryVatSetting.vue'
import LetterheadPreview from '@/features/settings/components/LetterheadPreview.vue'
import ProfileSections from '@/features/settings/components/ProfileSections.vue'
import { PAGE_SECTIONS, useSettingsProfile } from '@/features/settings/composables/useSettingsProfile'

const { form, errors, check } = useSettingsProfile()
</script>

<template>
  <div class="grid grid-cols-1 items-start gap-5 @min-[72rem]/settings:grid-cols-[minmax(0,1fr)_20rem]">
    <AppCard class="min-w-0 px-8 py-4">
      <ProfileSections :form="form" :errors="errors" :sections="PAGE_SECTIONS.invoicing" @check="check">
        <template #tax-extra>
          <OrdinaryVatSetting :regime="form.tax_regime" />
        </template>
      </ProfileSections>
    </AppCard>
    <aside class="@min-[72rem]/settings:sticky @min-[72rem]/settings:top-6">
      <LetterheadPreview :form="form" />
    </aside>
  </div>
</template>
