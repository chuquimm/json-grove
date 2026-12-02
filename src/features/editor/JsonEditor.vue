<script setup lang="ts">
import type { Content } from 'vanilla-jsoneditor'
import { FileJson } from '@lucide/vue'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useCurrentFile } from '../../shared/state/use-current-file.ts'
import EditorBanner from './EditorBanner.vue'
import EditorToolbar from './EditorToolbar.vue'
import { decodeJsonl, encodeJsonlContent, isJsonlPath } from './jsonl-codec.ts'
import { serializeEditorContent } from './lossless-parser.ts'
import { useJsonEditor } from './use-json-editor.ts'
import { useSaveShortcut } from './use-save-shortcut.ts'
import { useUnsavedWarning } from './use-unsaved-warning.ts'
import 'vanilla-jsoneditor/themes/jse-theme-dark.css'

const { t, locale } = useI18n()
const { state, isDirty, updateContent, save, discardAndReload } = useCurrentFile()

const editorHost = ref<HTMLDivElement | null>(null)
const keptLocalVersion = ref(false)
const jsonlErrorLine = ref<number | null>(null)
const hasJsonlEncodeError = ref(false)

let lastSyncedPath: string | null = null
let lastEditorOutput: string | null = null
let jsonlTrailingNewline = false

const isJsonl = computed(() => isJsonlPath(state.path))
const isSaving = computed(() => state.status === 'saving')

function handleEditorChange(updatedContent: Content): void {
  if (!state.path)
    return

  if (isJsonl.value) {
    const encoded = encodeJsonlContent(updatedContent, jsonlTrailingNewline)
    if (!encoded.ok) {
      hasJsonlEncodeError.value = true
      return
    }
    hasJsonlEncodeError.value = false
    jsonlErrorLine.value = null
    lastEditorOutput = encoded.text
    updateContent(encoded.text)
    return
  }

  const nextText = serializeEditorContent(updatedContent)
  lastEditorOutput = nextText
  updateContent(nextText)
}

const editor = useJsonEditor({
  target: editorHost,
  ariaLabel: t('app.regions.editor'),
  onChange: handleEditorChange,
})

const hasInvalidContent = computed(() =>
  editor.hasErrors.value || hasJsonlEncodeError.value || jsonlErrorLine.value !== null,
)

const canSave = computed(() =>
  state.path !== null && isDirty.value && !isSaving.value && !hasInvalidContent.value,
)

function triggerSave(): void {
  if (!canSave.value)
    return
  void save()
}

useSaveShortcut({
  canSave: () => canSave.value,
  onSave: triggerSave,
})

useUnsavedWarning(isDirty)

async function loadIntoEditor(path: string, rawContent: string): Promise<void> {
  lastSyncedPath = path
  lastEditorOutput = rawContent
  keptLocalVersion.value = false
  jsonlErrorLine.value = null
  hasJsonlEncodeError.value = false

  if (isJsonlPath(path)) {
    const decoded = decodeJsonl(rawContent)
    jsonlTrailingNewline = decoded.trailingNewline
    editor.setJsonlValidation(true, t('editor.jsonlRootArrayRequired'))
    if (decoded.ok) {
      editor.setContent(decoded.text)
    }
    else {
      jsonlErrorLine.value = decoded.line
      hasJsonlEncodeError.value = true
      editor.setContent(rawContent)
    }
  }
  else {
    jsonlTrailingNewline = false
    editor.setJsonlValidation(false, '')
    editor.setContent(rawContent)
  }

  await nextTick()
  editor.refresh()
}

function handleReload(): void {
  lastEditorOutput = null
  void discardAndReload()
}

function handleKeepLocal(): void {
  keptLocalVersion.value = true
}

watch(
  [
    () => state.path,
    () => state.content,
  ],
  ([path, content]) => {
    if (path === null) {
      lastSyncedPath = null
      lastEditorOutput = null
      keptLocalVersion.value = false
      jsonlErrorLine.value = null
      hasJsonlEncodeError.value = false
      return
    }
    if (path !== lastSyncedPath || content !== lastEditorOutput)
      void loadIntoEditor(path, content)
  },
)

watch(
  () => state.changedOnDisk,
  (changed) => {
    if (!changed)
      keptLocalVersion.value = false
  },
)

watch(locale, () => {
  if (isJsonl.value)
    editor.setJsonlValidation(true, t('editor.jsonlRootArrayRequired'))
})

onMounted(() => {
  editor.mount()
  if (state.path !== null)
    void loadIntoEditor(state.path, state.content)
})

onBeforeUnmount(() => {
  editor.destroy()
})
</script>

<template>
  <section class="flex h-full min-h-0 flex-col bg-surface">
    <EditorToolbar
      v-if="state.path !== null"
      :path="state.path"
      :is-dirty="isDirty"
      :is-saving="isSaving"
      :has-errors="hasInvalidContent"
      :mode="editor.mode.value"
      :is-jsonl="isJsonl"
      @save="triggerSave"
    />

    <EditorBanner
      :error="state.error"
      :jsonl-error-line="jsonlErrorLine"
      :changed-on-disk="state.changedOnDisk"
      :kept-local-version="keptLocalVersion"
      @reload="handleReload"
      @keep-local="handleKeepLocal"
    />

    <div
      v-if="state.path === null"
      class="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center"
    >
      <FileJson class="size-10 text-muted" aria-hidden="true" />
      <i18n-t keypath="app.emptyState" tag="p" class="max-w-md text-sm text-muted">
        <template #command>
          <code class="rounded bg-raised px-1.5 py-0.5 font-mono text-fg">jgrove file.json</code>
        </template>
      </i18n-t>
    </div>

    <div
      v-show="state.path !== null"
      ref="editorHost"
      class="editor-host jse-theme-dark min-h-0 flex-1 overflow-hidden"
    />
  </section>
</template>

<style scoped>
.editor-host {
  --jse-font-family: var(--font-sans);
  --jse-font-family-mono: var(--font-mono);
  --jse-background-color: var(--color-surface);
  --jse-text-color: var(--color-fg);
  --jse-text-color-inverse: var(--color-canvas);
  --jse-theme-color: var(--color-raised);
  --jse-theme-color-highlight: var(--color-border);
  --jse-menu-color: var(--color-fg);
  --jse-main-border: 1px solid var(--color-border);
  --jse-panel-background: var(--color-raised);
  --jse-panel-border: 1px solid var(--color-border);
  --jse-panel-background-border: 1px solid var(--color-border);
  --jse-panel-color: var(--color-fg);
  --jse-panel-color-readonly: var(--color-muted);
  --jse-panel-button-color-highlight: var(--color-fg);
  --jse-panel-button-background-highlight: var(--color-border);
  --jse-navigation-bar-background: var(--color-raised);
  --jse-navigation-bar-background-highlight: var(--color-border);
  --jse-navigation-bar-dropdown-color: var(--color-fg);
  --jse-context-menu-background: var(--color-raised);
  --jse-context-menu-background-highlight: var(--color-border);
  --jse-context-menu-separator-color: var(--color-border);
  --jse-context-menu-color: var(--color-fg);
  --jse-modal-background: var(--color-raised);
  --jse-modal-code-background: var(--color-surface);
  --jse-tooltip-background: var(--color-raised);
  --jse-tooltip-border: 1px solid var(--color-border);
  --jse-table-header-background: var(--color-raised);
  --jse-table-header-background-highlight: var(--color-border);
  --jse-selection-background-color: var(--color-raised);
  --jse-hover-background-color: var(--color-raised);
  --jse-input-background: var(--color-surface);
  --jse-input-border: 1px solid var(--color-border);
  --jse-input-border-focus: 1px solid var(--color-accent);
  --jse-button-primary-background: var(--color-accent);
  --jse-button-primary-background-highlight: var(--color-accent-strong);
  --jse-button-primary-color: var(--color-canvas);
  --jse-a-color: var(--color-accent);
  --jse-a-color-highlight: var(--color-accent-strong);
  --jse-error-color: var(--color-danger);
  --jse-warning-color: var(--color-warning);
  --jse-info-color: var(--color-info);
}

.editor-host :deep(.jse-main) {
  height: 100%;
  border-top: 0;
  border-left: 0;
  border-right: 0;
  border-bottom: 0;
}

.editor-host :deep(.jse-menu .jse-button.jse-group-button) {
  border-color: var(--color-border);
  color: var(--color-muted);
  cursor: pointer;
  transition:
    color 200ms,
    background-color 200ms;
}

.editor-host :deep(.jse-menu .jse-button.jse-group-button:hover) {
  color: var(--color-fg);
}

.editor-host :deep(.jse-menu .jse-button.jse-group-button.jse-selected) {
  border-color: var(--color-accent);
  background: var(--color-accent-soft);
  color: var(--color-accent);
  font-weight: 500;
}
</style>
