<script setup lang="ts">
import type { FieldProfile, JsonType, PrimitiveExample } from './profile-types.ts'
import { AlertTriangle, Check, ChevronDown, ChevronRight, Copy } from '@lucide/vue'
import { computed, onUnmounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { JSON_TYPES } from './profile-types.ts'

const props = defineProps<{
  field: FieldProfile
}>()

const { t } = useI18n()

const expanded = ref(false)
const copied = ref(false)
let copyResetTimer: ReturnType<typeof setTimeout> | null = null

const TYPE_COLOR_CLASSES: Record<JsonType, string> = {
  string: 'text-info',
  number: 'text-accent',
  boolean: 'text-warning',
  null: 'text-muted',
  object: 'text-fg',
  array: 'text-fg',
}

const activeTypes = computed(() =>
  JSON_TYPES.filter(type => props.field.types[type] > 0),
)

const presencePercent = computed(() => {
  if (props.field.parentCount <= 0)
    return 0
  return Math.round((props.field.present / props.field.parentCount) * 100)
})

const nullPercent = computed(() => {
  if (props.field.present <= 0)
    return 0
  return Math.round((props.field.nullCount / props.field.present) * 100)
})

interface FlagBadge {
  key: 'mixedTypes' | 'alwaysNull' | 'optional'
  toneClass: string
}

const activeFlags = computed<FlagBadge[]>(() => {
  const list: FlagBadge[] = []
  if (props.field.flags.mixedTypes)
    list.push({ key: 'mixedTypes', toneClass: 'text-warning' })
  if (props.field.flags.alwaysNull)
    list.push({ key: 'alwaysNull', toneClass: 'text-danger' })
  if (props.field.flags.optional)
    list.push({ key: 'optional', toneClass: 'text-warning' })
  return list
})

function formatExample(value: PrimitiveExample): string {
  return typeof value === 'string'
    ? JSON.stringify(value)
    : String(value)
}

async function copyJsonPath(): Promise<void> {
  try {
    await navigator.clipboard.writeText(props.field.jsonPath)
    copied.value = true
    if (copyResetTimer !== null)
      clearTimeout(copyResetTimer)
    copyResetTimer = setTimeout(() => {
      copied.value = false
      copyResetTimer = null
    }, 1500)
  }
  catch {
    copied.value = false
  }
}

onUnmounted(() => {
  if (copyResetTimer !== null)
    clearTimeout(copyResetTimer)
})
</script>

<template>
  <li class="px-3 py-2.5" :data-field-path="field.path">
    <div class="flex items-start justify-between gap-2">
      <button
        type="button"
        class="flex min-w-0 flex-1 cursor-pointer items-start gap-1.5 rounded text-left transition-colors duration-200 hover:text-accent"
        :aria-expanded="expanded"
        :aria-label="expanded
          ? t('profile.field.collapse', { path: field.path })
          : t('profile.field.expand', { path: field.path })"
        @click="expanded = !expanded"
      >
        <ChevronDown
          v-if="expanded"
          class="mt-0.5 size-3.5 shrink-0 text-muted"
          aria-hidden="true"
        />
        <ChevronRight
          v-else
          class="mt-0.5 size-3.5 shrink-0 text-muted"
          aria-hidden="true"
        />
        <span class="min-w-0 break-all font-mono text-xs font-medium text-fg">
          {{ field.path }}
        </span>
      </button>

      <button
        type="button"
        class="shrink-0 cursor-pointer rounded p-1 text-muted transition-colors duration-200 hover:bg-raised hover:text-fg"
        :aria-label="copied
          ? t('profile.field.copied', { path: field.jsonPath })
          : t('profile.field.copyPath', { path: field.jsonPath })"
        :title="field.jsonPath"
        @click="copyJsonPath"
      >
        <Check v-if="copied" class="size-3.5 text-accent" aria-hidden="true" />
        <Copy v-else class="size-3.5" aria-hidden="true" />
      </button>
    </div>

    <div class="mt-1.5 flex flex-wrap gap-1 pl-5">
      <span
        v-for="type in activeTypes"
        :key="type"
        class="inline-flex items-center rounded border border-border bg-raised px-1.5 py-0.5 font-mono text-[11px] font-medium"
        :class="TYPE_COLOR_CLASSES[type]"
      >
        {{ t(`profile.types.${type}`) }}
      </span>
    </div>

    <div class="mt-2 pl-5">
      <div class="h-1.5 w-full overflow-hidden rounded-full bg-raised" aria-hidden="true">
        <div
          class="h-full rounded-full transition-colors duration-200"
          :class="presencePercent < 100 ? 'bg-warning' : 'bg-accent'"
          :style="{ width: `${presencePercent}%` }"
        />
      </div>
      <div class="mt-1 flex items-center justify-between gap-2 font-mono text-[11px]">
        <span class="text-fg">{{ t('profile.field.presence', { percent: presencePercent }) }}</span>
        <span :class="nullPercent > 0 ? 'text-warning' : 'text-muted'">
          {{ t('profile.field.nullPercent', { percent: nullPercent }) }}
        </span>
      </div>
    </div>

    <div v-if="activeFlags.length > 0" class="mt-1.5 flex flex-wrap gap-1.5 pl-5">
      <span
        v-for="flag in activeFlags"
        :key="flag.key"
        class="inline-flex items-center gap-1 rounded border border-border bg-raised px-1.5 py-0.5 text-[11px] font-medium"
        :class="flag.toneClass"
      >
        <AlertTriangle class="size-3 shrink-0" aria-hidden="true" />
        <span>{{ t(`profile.flags.${flag.key}`) }}</span>
      </span>
    </div>

    <div
      v-if="expanded"
      class="mt-2.5 ml-5 space-y-2 rounded-md border border-border bg-canvas/60 p-2.5 text-xs"
    >
      <div>
        <div class="text-[11px] font-medium text-muted">
          {{ t('profile.field.examples') }}
        </div>
        <ul v-if="field.examples.length > 0" class="mt-1 space-y-1">
          <li
            v-for="(example, index) in field.examples"
            :key="index"
            class="break-all rounded bg-raised px-1.5 py-0.5 font-mono text-[11px] text-fg"
          >
            {{ formatExample(example) }}
          </li>
        </ul>
        <p v-else class="mt-1 text-[11px] text-muted">
          {{ t('profile.field.noExamples') }}
        </p>
      </div>

      <dl class="space-y-1 border-t border-border pt-2 text-[11px]">
        <div class="flex items-baseline justify-between gap-2">
          <dt class="text-muted">
            {{ t('profile.field.jsonPath') }}
          </dt>
          <dd class="break-all text-right font-mono text-fg">
            {{ field.jsonPath }}
          </dd>
        </div>

        <div class="flex items-baseline justify-between gap-2">
          <dt class="text-muted">
            {{ t('profile.field.presenceRatio', { present: field.present, parent: field.parentCount }) }}
          </dt>
          <dd v-if="field.distinct === '1000+'" class="font-mono text-fg">
            {{ t('profile.field.distinctCapped') }}
          </dd>
          <dd v-else-if="field.distinct > 0" class="font-mono text-fg">
            {{ t('profile.field.distinct', field.distinct) }}
          </dd>
        </div>

        <div v-if="field.number" class="flex items-baseline justify-between gap-2">
          <dt class="text-muted">
            {{ t('profile.field.numberRange') }}
          </dt>
          <dd class="font-mono text-accent">
            {{ field.number.min }} – {{ field.number.max }}
          </dd>
        </div>

        <div v-if="field.string" class="flex items-baseline justify-between gap-2">
          <dt class="text-muted">
            {{ t('profile.field.stringLength') }}
          </dt>
          <dd class="font-mono text-info">
            {{ t('profile.field.chars', { min: field.string.minLength, max: field.string.maxLength }, field.string.maxLength) }}
          </dd>
        </div>

        <div v-if="activeTypes.length > 1" class="flex items-baseline justify-between gap-2">
          <dt class="text-muted">
            {{ t('profile.field.typeBreakdown') }}
          </dt>
          <dd class="text-right font-mono text-fg">
            {{ activeTypes.map(type => `${t(`profile.types.${type}`)}: ${field.types[type]}`).join(', ') }}
          </dd>
        </div>
      </dl>
    </div>
  </li>
</template>
