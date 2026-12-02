import type { Content } from 'vanilla-jsoneditor'
import { isTextContent } from 'vanilla-jsoneditor'
import { LosslessJSONParser } from './lossless-parser.ts'

export type JsonlDecodeResult
  = | {
    ok: true
    items: unknown[]
    text: string
    trailingNewline: boolean
  }
  | {
    ok: false
    line: number
    message: string
    trailingNewline: boolean
  }

export type JsonlEncodeResult
  = | { ok: true, text: string }
    | { ok: false, reason: 'parse_error' | 'not_array' }

export function isJsonlPath(path: string | null): boolean {
  return path !== null && path.toLowerCase().endsWith('.jsonl')
}

export function decodeJsonl(raw: string): JsonlDecodeResult {
  const trailingNewline = raw.endsWith('\n')
  const items: unknown[] = []
  const lines = raw.split(/\r?\n/)

  for (let index = 0; index < lines.length; index++) {
    const line = lines[index] ?? ''
    if (!line.trim())
      continue
    try {
      items.push(LosslessJSONParser.parse(line))
    }
    catch (error) {
      const message = error instanceof Error
        ? error.message
        : String(error)
      return {
        ok: false,
        line: index + 1,
        message,
        trailingNewline,
      }
    }
  }

  return {
    ok: true,
    items,
    text: LosslessJSONParser.stringify(items, null, 2) ?? '[]',
    trailingNewline,
  }
}

export function encodeJsonl(items: unknown[], trailingNewline: boolean): string {
  if (items.length === 0)
    return ''
  const serialized = items.map(item => LosslessJSONParser.stringify(item) ?? 'null').join('\n')
  return trailingNewline
    ? `${serialized}\n`
    : serialized
}

export function encodeJsonlContent(content: Content, trailingNewline: boolean): JsonlEncodeResult {
  let value: unknown
  if (isTextContent(content)) {
    try {
      value = LosslessJSONParser.parse(content.text)
    }
    catch {
      return { ok: false, reason: 'parse_error' }
    }
  }
  else {
    value = content.json
  }

  if (!Array.isArray(value))
    return { ok: false, reason: 'not_array' }

  return {
    ok: true,
    text: encodeJsonl(value, trailingNewline),
  }
}
