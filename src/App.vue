<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import JsonEditor from './features/editor/JsonEditor.vue'
import FileSidebar from './features/files/FileSidebar.vue'
import ProfilePanel from './features/profile/ProfilePanel.vue'
import AppHeader from './shared/components/AppHeader.vue'

const { t } = useI18n()
</script>

<template>
  <div class="grid h-dvh grid-rows-[auto_1fr]">
    <AppHeader />
    <div class="grid min-h-0 grid-cols-[16rem_1fr_20rem]">
      <aside class="min-h-0 overflow-auto border-r border-border bg-surface" :aria-label="t('app.regions.files')">
        <FileSidebar />
      </aside>
      <main class="min-h-0 min-w-0" :aria-label="t('app.regions.editor')">
        <JsonEditor />
      </main>
      <aside class="min-h-0 overflow-auto border-l border-border bg-surface" :aria-label="t('app.regions.profile')">
        <ProfilePanel />
      </aside>
    </div>
  </div>
</template>
