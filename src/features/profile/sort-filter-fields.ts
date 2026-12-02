import type { FieldProfile, ProfileSortOption } from './profile-types.ts'
import { JSON_TYPES } from './profile-types.ts'

function issueWeight(field: FieldProfile): number {
  let score = 0
  if (field.flags.mixedTypes)
    score += 4
  if (field.flags.alwaysNull)
    score += 2
  if (field.flags.optional)
    score += 1
  return score
}

function presenceRatio(field: FieldProfile): number {
  return field.parentCount > 0
    ? field.present / field.parentCount
    : 0
}

function matchesFilter(field: FieldProfile, query: string): boolean {
  if (!query)
    return true
  if (field.path.toLowerCase().includes(query))
    return true
  return JSON_TYPES.some(type => field.types[type] > 0 && type.includes(query))
}

export function filterAndSortFields(
  fields: readonly FieldProfile[],
  rawQuery: string,
  sortBy: ProfileSortOption,
): FieldProfile[] {
  const query = rawQuery.trim().toLowerCase()
  const filtered = fields.filter(field => matchesFilter(field, query))

  return filtered.sort((a, b) => {
    if (sortBy === 'issues') {
      const diff = issueWeight(b) - issueWeight(a)
      if (diff !== 0)
        return diff
    }
    else if (sortBy === 'presence') {
      const diff = presenceRatio(b) - presenceRatio(a)
      if (diff !== 0)
        return diff
    }
    return a.path.localeCompare(b.path)
  })
}
