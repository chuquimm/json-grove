import { describe, expect, it } from 'vitest'
import { buildBreadcrumbs, findContainingRoot, parentDirectory, resolveStartDirectory } from './path-breadcrumbs.ts'

describe('findContainingRoot', () => {
  it('matches exact roots and nested paths without matching sibling prefixes', () => {
    const roots = ['/work/app', '/work/data']
    expect(findContainingRoot('/work/app', roots)).toBe('/work/app')
    expect(findContainingRoot('/work/app/nested', roots)).toBe('/work/app')
    expect(findContainingRoot('/work/app2/nested', roots)).toBeNull()
    expect(findContainingRoot('/work', roots)).toBeNull()
  })

  it('prefers the most specific root when roots are nested', () => {
    const roots = ['/work', '/work/sub']
    expect(findContainingRoot('/work/sub/dir', roots)).toBe('/work/sub')
    expect(findContainingRoot('/work/other', roots)).toBe('/work')
  })
})

describe('buildBreadcrumbs', () => {
  it('starts at the containing root and never includes segments above it', () => {
    const roots = ['/workspace/fixtures']
    expect(buildBreadcrumbs('/workspace/fixtures', roots)).toEqual([
      { label: 'fixtures', path: '/workspace/fixtures' },
    ])
    expect(buildBreadcrumbs('/workspace/fixtures/nested/deep', roots)).toEqual([
      { label: 'fixtures', path: '/workspace/fixtures' },
      { label: 'nested', path: '/workspace/fixtures/nested' },
      { label: 'deep', path: '/workspace/fixtures/nested/deep' },
    ])
  })

  it('returns an empty list for paths outside allowed roots', () => {
    expect(buildBreadcrumbs('/workspace', ['/workspace/fixtures'])).toEqual([])
    expect(buildBreadcrumbs('/etc/hosts', ['/workspace/fixtures'])).toEqual([])
  })

  it('handles filesystem root cleanly', () => {
    expect(buildBreadcrumbs('/data/json', ['/'])).toEqual([
      { label: '/', path: '/' },
      { label: 'data', path: '/data' },
      { label: 'json', path: '/data/json' },
    ])
  })
})

describe('parentDirectory', () => {
  it('extracts parent folder paths', () => {
    expect(parentDirectory('/a/b/file.json')).toBe('/a/b')
    expect(parentDirectory('/file.json')).toBe('/')
    expect(parentDirectory('relative.json')).toBeNull()
  })
})

describe('resolveStartDirectory', () => {
  const roots = ['/workspace/fixtures', '/workspace/extra']

  it('prefers initialDirectory when inside roots', () => {
    expect(resolveStartDirectory({
      initialDirectory: '/workspace/extra/sub',
      initialFile: '/workspace/fixtures/sample.json',
    }, roots)).toBe('/workspace/extra/sub')
  })

  it('falls back to the folder of initialFile', () => {
    expect(resolveStartDirectory({
      initialDirectory: null,
      initialFile: '/workspace/fixtures/nested/sample.json',
    }, roots)).toBe('/workspace/fixtures/nested')
  })

  it('falls back to the first root when session paths are missing or outside roots', () => {
    expect(resolveStartDirectory({
      initialDirectory: null,
      initialFile: null,
    }, roots)).toBe('/workspace/fixtures')
    expect(resolveStartDirectory({
      initialDirectory: '/outside',
      initialFile: '/also-outside/a.json',
    }, roots)).toBe('/workspace/fixtures')
  })
})
