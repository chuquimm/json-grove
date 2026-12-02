<script setup lang="ts">
import { useI18n } from 'vue-i18n'

const { t } = useI18n()
</script>

<template>
  <section class="p-4 text-sm text-muted">
    {{ t('profile.placeholder') }}
  </section>
</template>
