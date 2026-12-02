import type { Profile } from './profile-types.ts'
import type { ProfileStatus } from './use-profile.ts'
import { mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ref, shallowRef } from 'vue'
import { createI18n } from 'vue-i18n'
import en from './locales/en.json'
import { profileValue } from './profile-value.ts'
import ProfilePanel from './ProfilePanel.vue'

const mockStatus = ref<ProfileStatus>('empty')
const mockProfile = shallowRef<Profile | null>(null)

vi.mock('./use-profile.ts', () => ({
  useProfile: () => ({
    status: mockStatus,
    profile: mockProfile,
  }),
}))

function mountPanel() {
  const i18n = createI18n({
    legacy: false,
    locale: 'en',
    messages: {
      en: { profile: en },
    },
  })
  return mount(ProfilePanel, {
    global: {
      plugins: [i18n],
    },
  })
}

describe('profilePanel', () => {
  beforeEach(() => {
    mockStatus.value = 'empty'
    mockProfile.value = null
  })

  it('shows empty, loading, and invalid states', async () => {
    const wrapper = mountPanel()
    expect(wrapper.text()).toContain('Open a JSON or JSONL file')

    mockStatus.value = 'loading'
    await wrapper.vm.$nextTick()
    expect(wrapper.text()).toContain('Analyzing data structure')

    mockStatus.value = 'invalid'
    await wrapper.vm.$nextTick()
    expect(wrapper.text()).toContain('Cannot profile invalid JSON')
  })

  it('renders summary counts, sorts, and filters fields', async () => {
    mockProfile.value = profileValue([
      { id: 1, score: 10, note: 'hi' },
      { id: 2, score: 'high' },
    ])
    mockStatus.value = 'ready'

    const wrapper = mountPanel()

    expect(wrapper.text()).toContain('2 records')
    expect(wrapper.text()).toContain('3 fields')
    expect(wrapper.text()).toContain('2 issues')

    const initialOrder = wrapper.findAll('li[data-field-path]').map(li => li.attributes('data-field-path'))
    expect(initialOrder).toEqual(['[].score', '[].note', '[].id'])

    await wrapper.find('#profile-sort').setValue('path')
    const byPath = wrapper.findAll('li[data-field-path]').map(li => li.attributes('data-field-path'))
    expect(byPath).toEqual(['[].id', '[].note', '[].score'])

    await wrapper.find('#profile-filter').setValue('note')
    const filtered = wrapper.findAll('li[data-field-path]').map(li => li.attributes('data-field-path'))
    expect(filtered).toEqual(['[].note'])
  })
})
