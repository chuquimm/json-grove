import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '../../shared/api/api-error.ts'
import { useDirectoryBrowser } from './use-directory-browser.ts'

const rootsMock = vi.fn()
const directoryMock = vi.fn()
const readSessionMock = vi.fn()

vi.mock('../../shared/api/files-api.ts', () => ({
  filesApi: {
    roots: () => rootsMock(),
    directory: (path: string) => directoryMock(path),
  },
}))

vi.mock('../../shared/session/session.ts', () => ({
  readSession: () => readSessionMock(),
}))

describe('useDirectoryBrowser', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    readSessionMock.mockReturnValue({
      token: 't',
      initialFile: null,
      initialDirectory: null,
    })
    rootsMock.mockResolvedValue({
      roots: ['/work/fixtures', '/work/other'],
    })
    directoryMock.mockImplementation(async (path: string) => ({
      path,
      entries: [
        {
          name: 'sub',
          path: `${path}/sub`,
          kind: 'directory' as const,
        },
        {
          name: 'data.json',
          path: `${path}/data.json`,
          kind: 'file' as const,
          size: 42,
        },
      ],
    }))
  })

  it('initializes from session start directory and navigates up without leaving root', async () => {
    readSessionMock.mockReturnValue({
      token: 't',
      initialFile: '/work/fixtures/nested/file.json',
      initialDirectory: null,
    })
    const browser = useDirectoryBrowser()
    await browser.initialize()

    expect(browser.roots.value).toEqual(['/work/fixtures', '/work/other'])
    expect(browser.currentPath.value).toBe('/work/fixtures/nested')
    expect(browser.activeRoot.value).toBe('/work/fixtures')
    expect(browser.parentPath.value).toBe('/work/fixtures')

    await browser.goUp()
    expect(browser.currentPath.value).toBe('/work/fixtures')
    expect(browser.parentPath.value).toBeNull()

    directoryMock.mockClear()
    await browser.goUp()
    expect(directoryMock).not.toHaveBeenCalled()
  })

  it('refreshes the active folder or re-initializes when no folder is loaded', async () => {
    const browser = useDirectoryBrowser()
    await browser.refresh()
    expect(rootsMock).toHaveBeenCalledTimes(1)
    expect(browser.currentPath.value).toBe('/work/fixtures')

    directoryMock.mockClear()
    await browser.refresh()
    expect(directoryMock).toHaveBeenCalledWith('/work/fixtures')
  })

  it('ignores stale directory responses when navigating rapidly', async () => {
    let resolveFirst!: (value: unknown) => void
    const first = new Promise(resolve => (resolveFirst = resolve))

    directoryMock
      .mockReturnValueOnce(first)
      .mockResolvedValueOnce({
        path: '/work/other',
        entries: [],
      })

    const browser = useDirectoryBrowser()
    const firstLoad = browser.loadDirectory('/work/fixtures')
    const secondLoad = browser.loadDirectory('/work/other')
    await secondLoad

    resolveFirst({
      path: '/work/fixtures',
      entries: [
        {
          name: 'stale.json',
          path: '/work/fixtures/stale.json',
          kind: 'file',
          size: 10,
        },
      ],
    })
    await firstLoad

    expect(browser.currentPath.value).toBe('/work/other')
    expect(browser.entries.value).toEqual([])
  })

  it('maps API errors onto error state', async () => {
    rootsMock.mockRejectedValue(new ApiError('unauthorized'))
    const browser = useDirectoryBrowser()
    await browser.initialize()
    expect(browser.error.value).toBe('unauthorized')
    expect(browser.loading.value).toBe(false)
  })
})
