import { describe, expect, it, vi } from 'vitest'
import { createSaveShortcutHandler, isSaveShortcut } from './use-save-shortcut.ts'

function createKeyEvent(overrides: Partial<KeyboardEvent> = {}): KeyboardEvent {
  return new KeyboardEvent('keydown', {
    key: 's',
    cancelable: true,
    ...overrides,
  })
}

describe('use-save-shortcut', () => {
  it('recognizes Ctrl+S and Cmd+S regardless of key case', () => {
    expect(isSaveShortcut(createKeyEvent({ ctrlKey: true, key: 's' }))).toBe(true)
    expect(isSaveShortcut(createKeyEvent({ metaKey: true, key: 'S' }))).toBe(true)
    expect(isSaveShortcut(createKeyEvent({ key: 's' }))).toBe(false)
    expect(isSaveShortcut(createKeyEvent({ ctrlKey: true, shiftKey: true, key: 's' }))).toBe(false)
    expect(isSaveShortcut(createKeyEvent({ ctrlKey: true, altKey: true, key: 's' }))).toBe(false)
    expect(isSaveShortcut(createKeyEvent({ ctrlKey: true, key: 'a' }))).toBe(false)
  })

  it('prevents default and triggers save when allowed', () => {
    const onSave = vi.fn()
    const handler = createSaveShortcutHandler({
      canSave: () => true,
      onSave,
    })

    const event = createKeyEvent({ ctrlKey: true, key: 's' })
    handler(event)

    expect(event.defaultPrevented).toBe(true)
    expect(onSave).toHaveBeenCalledTimes(1)
  })

  it('prevents default without saving when saving is disabled', () => {
    const onSave = vi.fn()
    const handler = createSaveShortcutHandler({
      canSave: () => false,
      onSave,
    })

    const event = createKeyEvent({ metaKey: true, key: 's' })
    handler(event)

    expect(event.defaultPrevented).toBe(true)
    expect(onSave).not.toHaveBeenCalled()
  })

  it('ignores non-save keys without preventing default', () => {
    const onSave = vi.fn()
    const handler = createSaveShortcutHandler({
      canSave: () => true,
      onSave,
    })

    const event = createKeyEvent({ ctrlKey: true, key: 'k' })
    handler(event)

    expect(event.defaultPrevented).toBe(false)
    expect(onSave).not.toHaveBeenCalled()
  })
})
