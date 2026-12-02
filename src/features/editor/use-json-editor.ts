import type { Content, ContentErrors, JsonEditor, JSONEditorPropsOptional, OnChangeStatus, Validator } from 'vanilla-jsoneditor'
import type { Ref } from 'vue'
import { createJSONEditor, Mode, ValidationSeverity } from 'vanilla-jsoneditor'
import { ref } from 'vue'
import { LosslessJSONParser } from './lossless-parser.ts'

export interface UseJsonEditorOptions {
  target: Ref<HTMLDivElement | null>
  ariaLabel: string
  onChange: (content: Content, status: OnChangeStatus) => void
}

function hasContentErrors(errors: ContentErrors | undefined): boolean {
  if (!errors)
    return false
  if ('parseError' in errors)
    return true
  return errors.validationErrors.length > 0
}

function createJsonlValidator(message: string): Validator {
  return (json) => {
    if (Array.isArray(json))
      return []
    return [
      {
        path: [],
        message,
        severity: ValidationSeverity.error,
      },
    ]
  }
}

export function useJsonEditor(options: UseJsonEditorOptions) {
  let instance: JsonEditor | null = null
  const mode = ref<Mode>(Mode.tree)
  const hasErrors = ref(false)

  function syncValidation(): void {
    if (!instance)
      return
    try {
      hasErrors.value = hasContentErrors(instance.validate())
    }
    catch {
      hasErrors.value = true
    }
  }

  function mount(): void {
    if (!options.target.value || instance)
      return
    const props: JSONEditorPropsOptional = {
      content: { text: '' },
      mode: mode.value,
      ariaLabel: options.ariaLabel,
      indentation: 2,
      mainMenuBar: true,
      navigationBar: true,
      statusBar: true,
      parser: LosslessJSONParser,
      validationParser: LosslessJSONParser,
      onChange: (updatedContent, _previousContent, status) => {
        hasErrors.value = hasContentErrors(status.contentErrors)
        options.onChange(updatedContent, status)
      },
      onChangeMode: (nextMode) => {
        mode.value = nextMode
      },
    }
    instance = createJSONEditor({
      target: options.target.value,
      props,
    })
  }

  function destroy(): void {
    if (!instance)
      return
    const current = instance
    instance = null
    void current.destroy()
  }

  function setContent(text: string): void {
    if (!instance)
      return
    instance.set({ text })
    syncValidation()
  }

  function setJsonlValidation(enabled: boolean, message: string): void {
    if (!instance)
      return
    instance.updateProps({
      validator: enabled
        ? createJsonlValidator(message)
        : undefined,
    })
    syncValidation()
  }

  function refresh(): void {
    if (!instance)
      return
    void instance.refresh()
  }

  return {
    mode,
    hasErrors,
    mount,
    destroy,
    setContent,
    setJsonlValidation,
    refresh,
  }
}
