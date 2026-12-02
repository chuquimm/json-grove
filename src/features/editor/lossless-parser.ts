import type { Content, JSONParser } from 'vanilla-jsoneditor'
import { parse, stringify } from 'lossless-json'
import { isTextContent } from 'vanilla-jsoneditor'

export const LosslessJSONParser: JSONParser = {
  parse(text, reviver) {
    return parse(text, reviver ?? undefined)
  },
  stringify(value, replacer, space) {
    return stringify(value, replacer ?? undefined, space)
  },
}

export function serializeEditorContent(content: Content): string {
  if (isTextContent(content))
    return content.text
  return LosslessJSONParser.stringify(content.json, null, 2) ?? ''
}
