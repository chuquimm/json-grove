import { describe, expect, it } from 'vitest'
import { MAX_DISTINCT_COUNT, MAX_EXAMPLE_LENGTH, MAX_PROFILE_DEPTH } from './profile-types.ts'
import { profileValue } from './profile-value.ts'

function fieldByPath(profile: ReturnType<typeof profileValue>, path: string) {
  return profile.fields.find(field => field.path === path)
}

describe('profileValue', () => {
  it('profiles nested arrays of objects and collapses indices to []', () => {
    const input = {
      name: 'grove',
      items: [
        {
          id: 1,
          tags: ['alpha', 'beta'],
        },
        { id: 2, tags: null },
      ],
    }

    const profile = profileValue(input)

    expect(profile.summary).toEqual({
      recordCount: null,
      maxDepth: 4,
      totalFieldPaths: 5,
      issueCount: 0,
      depthTruncated: false,
    })

    const paths = profile.fields.map(field => field.path)
    expect(paths).toEqual([
      'name',
      'items',
      'items[].id',
      'items[].tags',
      'items[].tags[]',
    ])

    const idField = fieldByPath(profile, 'items[].id')!
    expect(idField.jsonPath).toBe('$.items[*].id')
    expect(idField.present).toBe(2)
    expect(idField.parentCount).toBe(2)
    expect(idField.types.number).toBe(2)
    expect(idField.number).toEqual({ min: 1, max: 2 })
    expect(idField.examples).toEqual([1, 2])
    expect(idField.distinct).toBe(2)

    const tagsField = fieldByPath(profile, 'items[].tags')!
    expect(tagsField.jsonPath).toBe('$.items[*].tags')
    expect(tagsField.types.array).toBe(1)
    expect(tagsField.types.null).toBe(1)
    expect(tagsField.nullCount).toBe(1)
    expect(tagsField.flags).toEqual({ mixedTypes: false, optional: false, alwaysNull: false })

    const tagItemField = fieldByPath(profile, 'items[].tags[]')!
    expect(tagItemField.jsonPath).toBe('$.items[*].tags[*]')
    expect(tagItemField.types.string).toBe(2)
    expect(tagItemField.string).toEqual({ minLength: 4, maxLength: 5 })
    expect(tagItemField.examples).toEqual(['alpha', 'beta'])
  })

  it('detects optional fields relative to parent object occurrences', () => {
    const input = [
      {
        id: 1,
        meta: { score: 10, note: 'ok' },
      },
      {
        id: 2,
        meta: { score: 20 },
      },
      { id: 3, meta: null },
    ]

    const profile = profileValue(input)

    expect(profile.summary.recordCount).toBe(3)

    const scoreField = fieldByPath(profile, '[].meta.score')!
    expect(scoreField.present).toBe(2)
    expect(scoreField.parentCount).toBe(2)
    expect(scoreField.flags.optional).toBe(false)

    const noteField = fieldByPath(profile, '[].meta.note')!
    expect(noteField.present).toBe(1)
    expect(noteField.parentCount).toBe(2)
    expect(noteField.flags.optional).toBe(true)
    expect(noteField.jsonPath).toBe('$[*].meta.note')
  })

  it('flags mixedTypes only when more than one non-null type appears', () => {
    const input = [
      { score: 10, label: 'a' },
      { score: '20', label: null },
      { score: null, label: 'b' },
    ]

    const profile = profileValue(input)

    const score = fieldByPath(profile, '[].score')!
    expect(score.types.number).toBe(1)
    expect(score.types.string).toBe(1)
    expect(score.types.null).toBe(1)
    expect(score.flags.mixedTypes).toBe(true)
    expect(score.number).toEqual({ min: 10, max: 10 })
    expect(score.string).toEqual({ minLength: 2, maxLength: 2 })

    const label = fieldByPath(profile, '[].label')!
    expect(label.flags.mixedTypes).toBe(false)
    expect(label.nullCount).toBe(1)
  })

  it('tracks nulls and flags alwaysNull fields', () => {
    const input = [
      { removedAt: null, reason: null },
      { removedAt: null },
    ]

    const profile = profileValue(input)

    const removedAt = fieldByPath(profile, '[].removedAt')!
    expect(removedAt.present).toBe(2)
    expect(removedAt.parentCount).toBe(2)
    expect(removedAt.nullCount).toBe(2)
    expect(removedAt.examples).toEqual([])
    expect(removedAt.distinct).toBe(0)
    expect(removedAt.flags).toEqual({ mixedTypes: false, optional: false, alwaysNull: true })

    const reason = fieldByPath(profile, '[].reason')!
    expect(reason.present).toBe(1)
    expect(reason.parentCount).toBe(2)
    expect(reason.nullCount).toBe(1)
    expect(reason.flags).toEqual({ mixedTypes: false, optional: true, alwaysNull: true })
  })

  it('profiles JSONL-style arrays of records and tracks recordCount', () => {
    const lines = [
      { event: 'click', ok: true, duration: 12.5 },
      { event: 'view', ok: false, duration: 0 },
      { event: 'click', ok: true, duration: -3 },
    ]

    const profile = profileValue(lines)

    expect(profile.summary.recordCount).toBe(3)
    expect(profile.summary.issueCount).toBe(0)

    const duration = fieldByPath(profile, '[].duration')!
    expect(duration.number).toEqual({ min: -3, max: 12.5 })

    const ok = fieldByPath(profile, '[].ok')!
    expect(ok.types.boolean).toBe(3)
    expect(ok.examples).toEqual([true, false])
    expect(ok.distinct).toBe(2)
  })

  it('keeps array element path when root or nested array contains primitives or mixed items', () => {
    const mixed = profileValue([
      { id: 1 },
      'stray',
      null,
    ])
    const rootItem = fieldByPath(mixed, '[]')!
    expect(rootItem.types.object).toBe(1)
    expect(rootItem.types.string).toBe(1)
    expect(rootItem.types.null).toBe(1)
    expect(rootItem.flags.mixedTypes).toBe(true)
    expect(rootItem.jsonPath).toBe('$[*]')

    const primitives = profileValue(['x', 'y', 'z'])
    expect(primitives.fields.map(f => f.path)).toEqual(['[]'])
    expect(primitives.fields[0]!.types.string).toBe(3)
  })

  it('truncates examples to 80 characters and keeps up to 3 distinct primitives', () => {
    const longText = 'a'.repeat(120)
    const input = [
      { value: longText },
      { value: longText },
      { value: 42 },
      { value: '42' },
      { value: 'fourth' },
    ]

    const profile = profileValue(input)
    const field = fieldByPath(profile, '[].value')!

    expect(field.examples).toHaveLength(3)
    expect(typeof field.examples[0]).toBe('string')
    expect((field.examples[0] as string).length).toBe(MAX_EXAMPLE_LENGTH)
    expect(field.examples[1]).toBe(42)
    expect(field.examples[2]).toBe('42')
    expect(field.distinct).toBe(4)
  })

  it('caps distinct count at 1000 and reports 1000+ beyond that', () => {
    const exact1000 = Array.from({ length: MAX_DISTINCT_COUNT }, (_, i) => ({ code: `v-${i}` }))
    exact1000.push({ code: 'v-0' })
    const exactProfile = profileValue(exact1000)
    expect(fieldByPath(exactProfile, '[].code')!.distinct).toBe(MAX_DISTINCT_COUNT)

    const over1000 = Array.from({ length: MAX_DISTINCT_COUNT + 5 }, (_, i) => ({ code: `v-${i}` }))
    const overProfile = profileValue(over1000)
    expect(fieldByPath(overProfile, '[].code')!.distinct).toBe('1000+')
  })

  it('stops gracefully at depth 64 for deeply nested objects and arrays', () => {
    let deepObject: Record<string, unknown> = { leaf: 'end' }
    for (let i = 0; i < 80; i++)
      deepObject = { next: deepObject }

    const objectProfile = profileValue(deepObject)
    expect(objectProfile.summary.maxDepth).toBe(MAX_PROFILE_DEPTH)
    expect(objectProfile.summary.depthTruncated).toBe(true)
    expect(objectProfile.fields.some(f => f.path.endsWith('.leaf'))).toBe(false)

    let deepArray: unknown = 'end'
    for (let i = 0; i < 80; i++)
      deepArray = [deepArray]

    const arrayProfile = profileValue(deepArray)
    expect(arrayProfile.summary.maxDepth).toBe(MAX_PROFILE_DEPTH)
    expect(arrayProfile.summary.depthTruncated).toBe(true)
  })

  it('keeps prototype-polluting keys harmless without mutating Object.prototype', () => {
    const protoKey = ['__', 'proto', '__'].join('')
    const raw = `{"${protoKey}":{"polluted":true},"constructor":{"x":1},"toString":"safe"}`
    const parsed = JSON.parse(raw) as unknown

    const profile = profileValue(parsed)

    expect(({} as Record<string, unknown>).polluted).toBeUndefined()
    expect(fieldByPath(profile, protoKey)).toBeDefined()
    expect(fieldByPath(profile, `${protoKey}.polluted`)?.types.boolean).toBe(1)
    expect(fieldByPath(profile, 'constructor.x')?.types.number).toBe(1)
    expect(fieldByPath(profile, 'toString')?.types.string).toBe(1)
  })

  it('formats JSONPath safely for keys with spaces, dots, or empty strings', () => {
    const input = {
      'first name': 'Ada',
      'a.b': 1,
      '': 'empty',
      'normal_key': true,
    }
    const profile = profileValue(input)

    expect(profile.fields.find(f => f.jsonPath === '$["first name"]')).toBeDefined()
    expect(profile.fields.find(f => f.jsonPath === '$["a.b"]')).toBeDefined()
    expect(profile.fields.find(f => f.jsonPath === '$[""]')?.examples).toEqual(['empty'])
    expect(fieldByPath(profile, 'normal_key')?.jsonPath).toBe('$.normal_key')
  })

  it('handles empty objects, empty arrays, and root primitives cleanly', () => {
    expect(profileValue({})).toEqual({
      summary: {
        recordCount: null,
        maxDepth: 0,
        totalFieldPaths: 0,
        issueCount: 0,
        depthTruncated: false,
      },
      fields: [],
    })

    expect(profileValue([])).toEqual({
      summary: {
        recordCount: 0,
        maxDepth: 0,
        totalFieldPaths: 0,
        issueCount: 0,
        depthTruncated: false,
      },
      fields: [],
    })

    const primitive = profileValue(42)
    expect(primitive.summary.totalFieldPaths).toBe(1)
    expect(primitive.fields[0]!.path).toBe('$')
    expect(primitive.fields[0]!.types.number).toBe(1)
  })
})
