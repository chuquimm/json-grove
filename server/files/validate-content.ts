import { extname } from 'node:path'
import { AppError } from '../errors.ts'

function parseOrThrow(text: string): void {
  try {
    JSON.parse(text)
  }
  catch {
    throw new AppError('invalid_json')
  }
}

export function validateContent(path: string, content: string): void {
  if (extname(path).toLowerCase() !== '.jsonl') {
    parseOrThrow(content)
    return
  }
  for (const line of content.split('\n')) {
    if (line.trim())
      parseOrThrow(line)
  }
}
