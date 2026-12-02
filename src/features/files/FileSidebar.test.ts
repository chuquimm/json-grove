import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { reactive, ref } from 'vue'
import { createAppI18n } from '../../i18n/create-app-i18n.ts'
import { LOCALE_STORAGE_KEY } from '../../i18n/supported-locales.ts'
import FileSidebar from './FileSidebar.vue'

const rootsMock = vi.fn()
const directoryMock = vi.fn()
const openMock = vi.fn()
const readSessionMock = vi.fn()
const connectedRef = ref(false)
const currentFileState = reactive({
  path: null as string | null,
})
const isDirtyRef = ref(false)

vi.mock('../../shared/api/files-api.ts', () => ({
  filesApi: {
    roots: () => rootsMock(),
    directory: (path: string) => directoryMock(path),
  },
}))

vi.mock('../../shared/session/session.ts', () => ({
  readSession: () => readSessionMock(),
}))

vi.mock('../../shared/state/use-current-file.ts', () => ({
  useCurrentFile: () => ({
    state: currentFileState,
    isDirty: isDirtyRef,
    open: openMock,
  }),
}))

vi.mock('./use-live-events.ts', () => ({
  useLiveEvents: () => ({
    connected: connectedRef,
  }),
}))

function mountSidebar() {
  localStorage.setItem(LOCALE_STORAGE_KEY, 'en')
  return mount(FileSidebar, {
    attachTo: document.body,
    global: {
      plugins: [
        createAppI18n(),
      ],
    },
  })
}

describe('file sidebar', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    connectedRef.value = true
    currentFileState.path = null
    isDirtyRef.value = false
    readSessionMock.mockReturnValue({
      token: 't',
      initialFile: null,
      initialDirectory: null,
    })
    rootsMock.mockResolvedValue({
      roots: ['/work/fixtures'],
    })
    directoryMock.mockImplementation(async (path: string) => {
      if (path === '/work/fixtures') {
        return {
          path: '/work/fixtures',
          entries: [
            { name: 'nested', path: '/work/fixtures/nested', kind: 'directory' },
            {
              name: 'sample.json',
              path: '/work/fixtures/sample.json',
              kind: 'file',
              size: 1536,
            },
          ],
        }
      }
      return {
        path: '/work/fixtures/nested',
        entries: [
          {
            name: 'deep.jsonl',
            path: '/work/fixtures/nested/deep.jsonl',
            kind: 'file',
            size: 512,
          },
        ],
      }
    })
  })

  it('lists folders first, displays file sizes, and navigates breadcrumbs within root', async () => {
    const wrapper = mountSidebar()
    await flushPromises()

    const items = wrapper.findAll('button[data-file-entry]')
    expect(items).toHaveLength(2)
    expect(items[0]!.text()).toContain('nested')
    expect(items[1]!.text()).toContain('sample.json')
    expect(items[1]!.text()).toContain('1.5 KB')
    expect(wrapper.find('button[aria-label="Go up one folder"]').exists()).toBe(false)

    await items[0]!.trigger('click')
    await flushPromises()

    expect(directoryMock).toHaveBeenCalledWith('/work/fixtures/nested')
    expect(wrapper.text()).toContain('deep.jsonl')
    expect(wrapper.text()).toContain('512 B')

    await wrapper.get('nav button').trigger('click')
    await flushPromises()
    expect(directoryMock).toHaveBeenLastCalledWith('/work/fixtures')
    wrapper.unmount()
  })

  it('highlights the active file with accent-soft and aria-current', async () => {
    currentFileState.path = '/work/fixtures/sample.json'
    const wrapper = mountSidebar()
    await flushPromises()

    const active = wrapper.get('button[aria-current="true"]')
    expect(active.text()).toContain('sample.json')
    expect(active.classes()).toContain('bg-accent-soft')
    wrapper.unmount()
  })

  it('asks for confirmation before opening another file with unsaved edits', async () => {
    currentFileState.path = '/work/fixtures/other.json'
    isDirtyRef.value = true
    const wrapper = mountSidebar()
    await flushPromises()

    const fileButton = wrapper.findAll('button[data-file-entry]')[1]!
    await fileButton.trigger('click')

    expect(openMock).not.toHaveBeenCalled()
    const dialog = wrapper.get('[role="alertdialog"]')
    expect(dialog.text()).toContain('You have unsaved changes. Discard them and open sample.json?')

    await dialog.findAll('button')[0]!.trigger('click')
    expect(wrapper.find('[role="alertdialog"]').exists()).toBe(false)
    expect(openMock).not.toHaveBeenCalled()

    await fileButton.trigger('click')
    await wrapper.get('[role="alertdialog"]').findAll('button')[1]!.trigger('click')
    expect(openMock).toHaveBeenCalledWith('/work/fixtures/sample.json')
    wrapper.unmount()
  })

  it('renders live connection status and supports keyboard list navigation', async () => {
    connectedRef.value = false
    const wrapper = mountSidebar()
    await flushPromises()

    expect(wrapper.get('[role="status"]').text()).toContain('Reconnecting...')
    connectedRef.value = true
    await flushPromises()
    expect(wrapper.get('[role="status"]').text()).toContain('Live updates on')

    const items = wrapper.findAll('button[data-file-entry]')
    const first = items[0]!.element as HTMLButtonElement
    const second = items[1]!.element as HTMLButtonElement
    first.focus()
    await items[0]!.trigger('keydown', { key: 'ArrowDown' })
    expect(document.activeElement).toBe(second)

    await items[1]!.trigger('keydown', { key: 'ArrowUp' })
    expect(document.activeElement).toBe(first)
    wrapper.unmount()
  })
})
