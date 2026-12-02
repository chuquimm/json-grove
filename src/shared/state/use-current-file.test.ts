import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '../api/api-error.ts'
import { filesApi } from '../api/files-api.ts'
import { useCurrentFile } from './use-current-file.ts'

vi.mock('../api/files-api.ts', () => ({
  filesApi: {
    read: vi.fn(),
    save: vi.fn(),
  },
}))

const read = vi.mocked(filesApi.read)
const save = vi.mocked(filesApi.save)

describe('useCurrentFile', () => {
  beforeEach(async () => {
    vi.resetAllMocks()
    read.mockResolvedValue({
      path: '/a.json',
      content: '{}',
      size: 2,
      hash: 'h1',
      modifiedAt: 1,
    })
    await useCurrentFile().open('/a.json')
  })

  it('tracks dirty state and saves with the base hash', async () => {
    const file = useCurrentFile()
    file.updateContent('{"a":1}')
    expect(file.isDirty.value).toBe(true)
    save.mockResolvedValue({ hash: 'h2', modifiedAt: 2 })
    await file.save()
    expect(save).toHaveBeenCalledWith({ path: '/a.json', content: '{"a":1}', baseHash: 'h1' })
    expect(file.isDirty.value).toBe(false)
    expect(file.state.hash).toBe('h2')
  })

  it('keeps the draft and exposes the error when saving fails', async () => {
    const file = useCurrentFile()
    file.updateContent('{"b":1}')
    save.mockRejectedValue(new ApiError('conflict'))
    await file.save()
    expect(file.state.error).toBe('conflict')
    expect(file.state.content).toBe('{"b":1}')
  })

  it('flags disk changes instead of overwriting unsaved edits', async () => {
    const file = useCurrentFile()
    file.updateContent('{"c":1}')
    await file.handleDiskChange('/a.json', 'other')
    expect(file.state.changedOnDisk).toBe(true)
    expect(file.state.content).toBe('{"c":1}')
  })

  it('reloads clean files when they change on disk', async () => {
    const file = useCurrentFile()
    read.mockResolvedValue({
      path: '/a.json',
      content: '{"d":1}',
      size: 7,
      hash: 'h3',
      modifiedAt: 3,
    })
    await file.handleDiskChange('/a.json', 'h3')
    expect(file.state.content).toBe('{"d":1}')
  })

  it('ignores events for its own saves', async () => {
    const file = useCurrentFile()
    read.mockClear()
    await file.handleDiskChange('/a.json', 'h1')
    expect(read).not.toHaveBeenCalled()
  })
})
