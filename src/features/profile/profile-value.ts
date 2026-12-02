import type {
  FieldProfile,
  JsonType,
  NumberStats,
  PrimitiveExample,
  Profile,
  StringStats,
  TypeCounts,
} from './profile-types.ts'
import {
  MAX_DISTINCT_COUNT,
  MAX_EXAMPLE_LENGTH,
  MAX_EXAMPLES,
  MAX_PROFILE_DEPTH,
} from './profile-types.ts'

const NEEDS_BRACKETS = /[.[\]]/
const SIMPLE_IDENTIFIER = /^[A-Z_$][\w$]*$/i
const NON_NULL_TYPES: readonly JsonType[] = [
  'string',
  'number',
  'boolean',
  'object',
  'array',
]

interface FieldAccumulator {
  path: string
  jsonPath: string
  parentPath: string | null
  isArrayElement: boolean
  types: TypeCounts
  present: number
  nullCount: number
  examples: PrimitiveExample[]
  seenPrimitives: Set<string>
  distinctCapped: boolean
  number: NumberStats | null
  string: StringStats | null
}

function emptyTypeCounts(): TypeCounts {
  return {
    string: 0,
    number: 0,
    boolean: 0,
    null: 0,
    object: 0,
    array: 0,
  }
}

function classifyValue(value: unknown): JsonType {
  if (value === null)
    return 'null'
  if (Array.isArray(value))
    return 'array'
  if (typeof value === 'string')
    return 'string'
  if (typeof value === 'number')
    return 'number'
  if (typeof value === 'boolean')
    return 'boolean'
  return 'object'
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function appendDisplayKey(parent: string, key: string): string {
  if (key.length === 0 || NEEDS_BRACKETS.test(key))
    return `${parent}[${JSON.stringify(key)}]`
  return parent
    ? `${parent}.${key}`
    : key
}

function appendJsonPathKey(parent: string, key: string): string {
  if (SIMPLE_IDENTIFIER.test(key))
    return `${parent}.${key}`
  return `${parent}[${JSON.stringify(key)}]`
}

function truncateExample(value: PrimitiveExample): PrimitiveExample {
  if (typeof value !== 'string' || value.length <= MAX_EXAMPLE_LENGTH)
    return value
  return `${value.slice(0, MAX_EXAMPLE_LENGTH - 1)}…`
}

function recordValue(acc: FieldAccumulator, value: unknown): JsonType {
  const kind = classifyValue(value)
  acc.types[kind] += 1
  acc.present += 1

  if (kind === 'null') {
    acc.nullCount += 1
    return kind
  }

  if (kind === 'string') {
    const text = value as string
    const len = text.length
    if (acc.string === null) {
      acc.string = { minLength: len, maxLength: len }
    }
    else {
      if (len < acc.string.minLength)
        acc.string.minLength = len
      if (len > acc.string.maxLength)
        acc.string.maxLength = len
    }
    trackPrimitive(acc, text)
    return kind
  }

  if (kind === 'number') {
    const num = value as number
    if (!Number.isNaN(num)) {
      if (acc.number === null) {
        acc.number = { min: num, max: num }
      }
      else {
        if (num < acc.number.min)
          acc.number.min = num
        if (num > acc.number.max)
          acc.number.max = num
      }
      trackPrimitive(acc, num)
    }
    return kind
  }

  if (kind === 'boolean') {
    trackPrimitive(acc, value as boolean)
    return kind
  }

  return kind
}

function trackPrimitive(acc: FieldAccumulator, value: PrimitiveExample): void {
  if (acc.distinctCapped)
    return

  const key = `${typeof value}:${String(value)}`
  if (acc.seenPrimitives.has(key))
    return

  if (acc.examples.length < MAX_EXAMPLES)
    acc.examples.push(truncateExample(value))

  if (acc.seenPrimitives.size >= MAX_DISTINCT_COUNT) {
    acc.distinctCapped = true
    acc.seenPrimitives.clear()
    return
  }

  acc.seenPrimitives.add(key)
}

function toFieldProfile(acc: FieldAccumulator, containerCounts: Map<string, number>): FieldProfile {
  const parentCount = acc.parentPath === null
    ? acc.present
    : (containerCounts.get(acc.parentPath) ?? acc.present)

  const nonNullTypes = NON_NULL_TYPES.reduce((count, type) => count + (acc.types[type] > 0
    ? 1
    : 0), 0)

  return {
    path: acc.path,
    jsonPath: acc.jsonPath,
    types: acc.types,
    present: acc.present,
    parentCount,
    nullCount: acc.nullCount,
    examples: acc.examples,
    distinct: acc.distinctCapped ? '1000+' : acc.seenPrimitives.size,
    number: acc.number,
    string: acc.string,
    flags: {
      mixedTypes: nonNullTypes > 1,
      optional: acc.present < parentCount,
      alwaysNull: acc.present > 0 && acc.nullCount === acc.present,
    },
  }
}

export function profileValue(root: unknown): Profile {
  const fieldsByPath = new Map<string, FieldAccumulator>()
  const containerCounts = new Map<string, number>()
  const parentsWithChildren = new Set<string>()

  let maxDepth = 0
  let depthTruncated = false

  function getOrCreateField(
    path: string,
    jsonPath: string,
    parentPath: string | null,
    isArrayElement: boolean,
  ): FieldAccumulator {
    let acc = fieldsByPath.get(path)
    if (!acc) {
      acc = {
        path,
        jsonPath,
        parentPath,
        isArrayElement,
        types: emptyTypeCounts(),
        present: 0,
        nullCount: 0,
        examples: [],
        seenPrimitives: new Set<string>(),
        distinctCapped: false,
        number: null,
        string: null,
      }
      fieldsByPath.set(path, acc)
    }
    return acc
  }

  function visitContainer(value: unknown, path: string, jsonPath: string, depth: number): void {
    if (Array.isArray(value)) {
      if (value.length === 0)
        return
      if (depth >= MAX_PROFILE_DEPTH) {
        depthTruncated = true
        return
      }

      const nextDepth = depth + 1
      if (nextDepth > maxDepth)
        maxDepth = nextDepth

      const elemPath = `${path}[]`
      const elemJsonPath = `${jsonPath}[*]`

      for (const item of value) {
        const acc = getOrCreateField(elemPath, elemJsonPath, null, true)
        const kind = recordValue(acc, item)
        if (kind === 'object' || kind === 'array')
          visitContainer(item, elemPath, elemJsonPath, nextDepth)
      }
      return
    }

    if (isPlainObject(value)) {
      const entries = Object.entries(value)
      containerCounts.set(path, (containerCounts.get(path) ?? 0) + 1)

      if (entries.length === 0)
        return
      if (depth >= MAX_PROFILE_DEPTH) {
        depthTruncated = true
        return
      }

      const nextDepth = depth + 1
      if (nextDepth > maxDepth)
        maxDepth = nextDepth

      parentsWithChildren.add(path)

      for (const [key, child] of entries) {
        const childPath = appendDisplayKey(path, key)
        const childJsonPath = appendJsonPathKey(jsonPath, key)
        const acc = getOrCreateField(childPath, childJsonPath, path, false)
        const kind = recordValue(acc, child)
        if (kind === 'object' || kind === 'array')
          visitContainer(child, childPath, childJsonPath, nextDepth)
      }
    }
  }

  if (Array.isArray(root) || isPlainObject(root)) {
    visitContainer(root, '', '$', 0)
  }
  else {
    const acc = getOrCreateField('$', '$', null, false)
    recordValue(acc, root)
  }

  const fields: FieldProfile[] = []
  let issueCount = 0

  for (const acc of fieldsByPath.values()) {
    // Pure arrays of objects are represented by their child field paths to avoid redundant wrapper rows.
    const isPureObjectArrayItem = acc.isArrayElement
      && acc.types.object === acc.present
      && parentsWithChildren.has(acc.path)

    if (isPureObjectArrayItem)
      continue

    const field = toFieldProfile(acc, containerCounts)
    if (field.flags.mixedTypes || field.flags.optional || field.flags.alwaysNull)
      issueCount += 1
    fields.push(field)
  }

  return {
    summary: {
      recordCount: Array.isArray(root)
        ? root.length
        : null,
      maxDepth,
      totalFieldPaths: fields.length,
      issueCount,
      depthTruncated,
    },
    fields,
  }
}
