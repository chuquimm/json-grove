import type { JSONEditorPropsOptional } from 'vanilla-jsoneditor'
import { isLosslessNumber } from 'lossless-json'
import { createJSONEditor, Mode } from 'vanilla-jsoneditor'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { filesApi } from '../../shared/api/files-api.ts'
import { useCurrentFile } from '../../shared/state/use-current-file.ts'
import { LosslessJSONParser, serializeEditorContent } from './lossless-parser.ts'

vi.mock('../../shared/api/files-api.ts', () => ({
  filesApi: {
    read: vi.fn(),
    save: vi.fn(),
  },
}))

const read = vi.mocked(filesApi.read)
const save = vi.mocked(filesApi.save)

describe('lossless-parser', () => {
  let target: HTMLDivElement

  beforeEach(() => {
    vi.resetAllMocks()
    target = document.createElement('div')
    document.body.appendChild(target)
  })

  afterEach(() => {
    target.remove()
  })

  it('preserves 12345678901234567890 through a tree-mode edit and save round trip', async () => {
    const initial = '{"bigId":12345678901234567890,"name":"before"}'
    read.mockResolvedValue({
      path: '/big.json',
      content: initial,
      size: initial.length,
      hash: 'h1',
      modifiedAt: 1,
    })
    save.mockResolvedValue({ hash: 'h2', modifiedAt: 2 })

    const currentFile = useCurrentFile()
    await currentFile.open('/big.json')

    const props: JSONEditorPropsOptional = {
      content: { text: currentFile.state.content },
      mode: Mode.tree,
      parser: LosslessJSONParser,
      validationParser: LosslessJSONParser,
    }
    const editor = createJSONEditor({ target, props })

    try {
      const patched = editor.patch([
        { op: 'replace', path: '/name', value: 'after' },
      ])
      const record = patched.json as Record<string, unknown>
      expect(isLosslessNumber(record.bigId)).toBe(true)

      currentFile.updateContent(serializeEditorContent({ json: patched.json }))
      await currentFile.save()

      expect(save).toHaveBeenCalledTimes(1)
      const savedContent = save.mock.calls[0]?.[0].content ?? ''
      expect(savedContent).toContain('12345678901234567890')
      expect(savedContent).toContain('"name": "after"')
      expect(currentFile.isDirty.value).toBe(false)
    }
    finally {
      await editor.destroy()
    }
  })
})
