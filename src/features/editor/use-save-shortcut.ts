import { onBeforeUnmount, onMounted } from 'vue'

export interface SaveShortcutOptions {
  canSave: () => boolean
  onSave: () => void | Promise<void>
}

export function isSaveShortcut(event: Pick<KeyboardEvent, 'ctrlKey' | 'metaKey' | 'altKey' | 'shiftKey' | 'key'>): boolean {
  return (event.ctrlKey || event.metaKey)
    && !event.altKey
    && !event.shiftKey
    && event.key.toLowerCase() === 's'
}

export function createSaveShortcutHandler(options: SaveShortcutOptions): (event: KeyboardEvent) => void {
  return (event: KeyboardEvent) => {
    if (!isSaveShortcut(event))
      return
    event.preventDefault()
    if (options.canSave())
      void options.onSave()
  }
}

export function useSaveShortcut(options: SaveShortcutOptions): void {
  const handleKeydown = createSaveShortcutHandler(options)

  onMounted(() => {
    window.addEventListener('keydown', handleKeydown, { capture: true })
  })

  onBeforeUnmount(() => {
    window.removeEventListener('keydown', handleKeydown, { capture: true })
  })
}
