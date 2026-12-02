import type { FieldProfile } from './profile-types.ts'
import { describe, expect, it } from 'vitest'
import { filterAndSortFields } from './sort-filter-fields.ts'

function makeField(overrides: Partial<FieldProfile> & { path: string }): FieldProfile {
  return {
    jsonPath: `$.${overrides.path}`,
    types: {
      string: 1,
      number: 0,
      boolean: 0,
      null: 0,
      object: 0,
      array: 0,
    },
    present: 10,
    parentCount: 10,
    nullCount: 0,
    examples: [],
    distinct: 1,
    number: null,
    string: null,
    flags: { mixedTypes: false, optional: false, alwaysNull: false },
    ...overrides,
  }
}

describe('filterAndSortFields', () => {
  const fields: FieldProfile[] = [
    makeField({ path: 'z_clean', present: 10, parentCount: 10 }),
    makeField({
      path: 'b_optional',
      present: 5,
      parentCount: 10,
      flags: { mixedTypes: false, optional: true, alwaysNull: false },
    }),
    makeField({
      path: 'm_mixed',
      present: 8,
      parentCount: 10,
      types: {
        string: 4,
        number: 4,
        boolean: 0,
        null: 0,
        object: 0,
        array: 0,
      },
      flags: { mixedTypes: true, optional: true, alwaysNull: false },
    }),
    makeField({
      path: 'a_always_null',
      present: 10,
      parentCount: 10,
      nullCount: 10,
      types: {
        string: 0,
        number: 0,
        boolean: 0,
        null: 10,
        object: 0,
        array: 0,
      },
      flags: { mixedTypes: false, optional: false, alwaysNull: true },
    }),
  ]

  it('sorts alphabetically by path', () => {
    const result = filterAndSortFields(fields, '', 'path')
    expect(result.map(f => f.path)).toEqual([
      'a_always_null',
      'b_optional',
      'm_mixed',
      'z_clean',
    ])
  })

  it('sorts by presence descending with path tie-breaker', () => {
    const result = filterAndSortFields(fields, '', 'presence')
    expect(result.map(f => f.path)).toEqual([
      'a_always_null',
      'z_clean',
      'm_mixed',
      'b_optional',
    ])
  })

  it('sorts issues first prioritized by severity', () => {
    const result = filterAndSortFields(fields, '', 'issues')
    expect(result.map(f => f.path)).toEqual([
      'm_mixed',
      'a_always_null',
      'b_optional',
      'z_clean',
    ])
  })

  it('filters case-insensitively by path or active type name', () => {
    expect(filterAndSortFields(fields, 'MIXED', 'path').map(f => f.path)).toEqual(['m_mixed'])
    expect(filterAndSortFields(fields, 'number', 'path').map(f => f.path)).toEqual(['m_mixed'])
    expect(filterAndSortFields(fields, 'missing', 'path')).toEqual([])
  })
})
