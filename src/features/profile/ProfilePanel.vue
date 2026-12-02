<script setup lang="ts">
import type { ProfileSortOption } from './profile-types.ts'
import { AlertCircle, AlertTriangle, FileJson, Loader2, Search, X } from '@lucide/vue'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import ProfileFieldRow from './ProfileFieldRow.vue'
import { filterAndSortFields } from './sort-filter-fields.ts'
import { useProfile } from './use-profile.ts'

const { t } = useI18n()
const { status, profile } = useProfile()

const filterQuery = ref('')
const sortBy = ref<ProfileSortOption>('issues')

const visibleFields = computed(() => {
  if (!profile.value)
    return []
  return filterAndSortFields(profile.value.fields, filterQuery.value, sortBy.value)
})

function onSortChange(event: Event): void {
  sortBy.value = (event.target as HTMLSelectElement).value as ProfileSortOption
}
</script>

<template>
  <section class="flex h-full flex-col">
    <header class="shrink-0 border-b border-border bg-surface px-3 py-3">
      <div class="flex items-center justify-between gap-2">
        <h2 class="text-sm font-semibold text-fg">
          {{ t('profile.title') }}
        </h2>
        <span
          v-if="status === 'loading' && profile"
          role="status"
          class="inline-flex items-center gap-1 text-xs text-muted"
        >
          <Loader2 class="size-3.5 animate-spin" aria-hidden="true" />
          <span>{{ t('profile.updating') }}</span>
        </span>
      </div>

      <template v-if="profile">
        <div class="mt-2 flex flex-wrap items-center gap-1.5 text-xs">
          <span
            v-if="profile.summary.recordCount !== null"
            class="rounded border border-border bg-raised px-1.5 py-0.5 font-mono text-fg"
          >
            {{ t('profile.summary.records', profile.summary.recordCount) }}
          </span>
          <span class="rounded border border-border bg-raised px-1.5 py-0.5 font-mono text-fg">
            {{ t('profile.summary.fields', profile.summary.totalFieldPaths) }}
          </span>
          <span class="rounded border border-border bg-raised px-1.5 py-0.5 font-mono text-muted">
            {{ profile.summary.depthTruncated
              ? t('profile.summary.depthTruncated', { depth: profile.summary.maxDepth })
              : t('profile.summary.maxDepth', { depth: profile.summary.maxDepth }) }}
          </span>
          <span
            v-if="profile.summary.issueCount > 0"
            class="inline-flex items-center gap-1 rounded border border-border bg-raised px-1.5 py-0.5 font-mono text-warning"
          >
            <AlertTriangle class="size-3 shrink-0" aria-hidden="true" />
            <span>{{ t('profile.summary.issues', profile.summary.issueCount) }}</span>
          </span>
        </div>

        <div class="mt-3 space-y-2">
          <div class="relative">
            <label for="profile-filter" class="sr-only">
              {{ t('profile.controls.filterLabel') }}
            </label>
            <Search
              class="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted"
              aria-hidden="true"
            />
            <input
              id="profile-filter"
              v-model="filterQuery"
              type="search"
              class="w-full rounded-md border border-border bg-raised py-1.5 pr-7 pl-8 text-xs text-fg placeholder:text-muted transition-colors duration-200 hover:border-accent"
              :placeholder="t('profile.controls.filterPlaceholder')"
            >
            <button
              v-if="filterQuery"
              type="button"
              class="absolute top-1/2 right-1.5 -translate-y-1/2 cursor-pointer rounded p-0.5 text-muted transition-colors duration-200 hover:bg-surface hover:text-fg"
              :aria-label="t('profile.controls.clearFilter')"
              @click="filterQuery = ''"
            >
              <X class="size-3.5" aria-hidden="true" />
            </button>
          </div>

          <div class="flex items-center justify-between gap-2 text-xs">
            <label for="profile-sort" class="shrink-0 text-muted">
              {{ t('profile.controls.sortLabel') }}
            </label>
            <select
              id="profile-sort"
              class="min-w-0 flex-1 cursor-pointer rounded-md border border-border bg-raised px-2 py-1 text-xs text-fg transition-colors duration-200 hover:border-accent"
              :value="sortBy"
              @change="onSortChange"
            >
              <option value="issues">
                {{ t('profile.controls.sort.issues') }}
              </option>
              <option value="path">
                {{ t('profile.controls.sort.path') }}
              </option>
              <option value="presence">
                {{ t('profile.controls.sort.presence') }}
              </option>
            </select>
          </div>
        </div>
      </template>
    </header>

    <div class="min-h-0 flex-1 overflow-auto">
      <div
        v-if="status === 'empty'"
        class="flex flex-col items-center justify-center gap-2 p-6 text-center text-sm text-muted"
      >
        <FileJson class="size-7 text-muted" aria-hidden="true" />
        <p>{{ t('profile.states.empty') }}</p>
      </div>

      <div
        v-else-if="status === 'loading' && !profile"
        role="status"
        class="flex flex-col items-center justify-center gap-2 p-6 text-center text-sm text-muted"
      >
        <Loader2 class="size-6 animate-spin text-accent" aria-hidden="true" />
        <p>{{ t('profile.states.loading') }}</p>
      </div>

      <div
        v-else-if="status === 'invalid'"
        role="alert"
        class="m-3 flex items-start gap-2.5 rounded-md border border-danger/40 bg-raised p-3 text-xs"
      >
        <AlertCircle class="mt-0.5 size-4 shrink-0 text-danger" aria-hidden="true" />
        <div class="space-y-1">
          <p class="font-medium text-danger">
            {{ t('profile.states.invalidTitle') }}
          </p>
          <p class="text-muted">
            {{ t('profile.states.invalidDescription') }}
          </p>
        </div>
      </div>

      <p
        v-else-if="profile && profile.fields.length === 0"
        class="p-6 text-center text-sm text-muted"
      >
        {{ t('profile.states.noFields') }}
      </p>

      <p
        v-else-if="profile && visibleFields.length === 0"
        class="p-6 text-center text-sm text-muted"
      >
        {{ t('profile.states.noMatches') }}
      </p>

      <ul v-else-if="profile" class="divide-y divide-border">
        <ProfileFieldRow
          v-for="field in visibleFields"
          :key="field.path"
          :field="field"
        />
      </ul>
    </div>
  </section>
</template>
