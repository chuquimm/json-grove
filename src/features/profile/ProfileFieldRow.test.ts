import type { FieldProfile } from './profile-types.ts'
import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createI18n } from 'vue-i18n'
import en from './locales/en.json'
import ProfileFieldRow from './ProfileFieldRow.vue'

function makeI18n() {
  return createI18n({
    legacy: false,
    locale: 'en',
    messages: {
      en: { profile: en },
    },
  })
}

const sampleField: FieldProfile = {
  path: 'items[].tags',
  jsonPath: '$.items[*].tags',
  types: {
    string: 2,
    number: 1,
    boolean: 0,
    null: 1,
    object: 0,
    array: 0,
  },
  present: 4,
  parentCount: 5,
  nullCount: 1,
  examples: ['alpha', 42],
  distinct: 3,
  number: { min: 42, max: 42 },
  string: { minLength: 5, maxLength: 5 },
  flags: {
    mixedTypes: true,
    optional: true,
    alwaysNull: false,
  },
}

describe('profileFieldRow', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('renders path, colored type badges, presence %, null %, and warning flags', () => {
    const wrapper = mount(ProfileFieldRow, {
      props: { field: sampleField },
      global: {
        plugins: [
          makeI18n(),
        ],
      },
    })

    expect(wrapper.text()).toContain('items[].tags')
    expect(wrapper.text()).toContain('80% present')
    expect(wrapper.text()).toContain('25% null')
    expect(wrapper.text()).toContain('Mixed types')
    expect(wrapper.text()).toContain('Optional')
    expect(wrapper.find('.text-info').text()).toBe('string')
    expect(wrapper.find('.text-accent').text()).toBe('number')
    expect(wrapper.find('.text-muted.font-mono').text()).toBe('null')
  })

  it('expands to display examples and stats on click', async () => {
    const wrapper = mount(ProfileFieldRow, {
      props: { field: sampleField },
      global: {
        plugins: [
          makeI18n(),
        ],
      },
    })

    expect(wrapper.text()).not.toContain('"alpha"')

    const toggle = wrapper.find('button[aria-expanded]')
    await toggle.trigger('click')

    expect(toggle.attributes('aria-expanded')).toBe('true')
    expect(wrapper.text()).toContain('"alpha"')
    expect(wrapper.text()).toContain('42')
    expect(wrapper.text()).toContain('3 distinct values')
    expect(wrapper.text()).toContain('$.items[*].tags')
  })

  it('copies the JSONPath when the copy button is clicked', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    })

    const wrapper = mount(ProfileFieldRow, {
      props: { field: sampleField },
      global: {
        plugins: [
          makeI18n(),
        ],
      },
    })

    const copyButton = wrapper.find('button[title="$.items[*].tags"]')
    await copyButton.trigger('click')

    expect(writeText).toHaveBeenCalledWith('$.items[*].tags')
    expect(copyButton.attributes('aria-label')).toContain('Copied $.items[*].tags')
  })
})
