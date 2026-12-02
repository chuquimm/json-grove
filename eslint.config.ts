import antfu from '@antfu/eslint-config'
import vueA11y from 'eslint-plugin-vuejs-accessibility'

export default antfu(
  {
    vue: true,
    typescript: true,
    formatters: true,
    ignores: ['research_notes/**', 'reports/**', 'e2e/fixtures/**'],
  },
  ...vueA11y.configs['flat/recommended'],
  {
    rules: {
      'vue/no-v-html': 'error',
      'vuejs-accessibility/label-has-for': [
        'error',
        {
          required: {
            some: ['nesting', 'id'],
          },
        },
      ],
      'no-restricted-syntax': [
        'error',
        { selector: 'Literal[value=/^__proto__$/]', message: 'Avoid __proto__ access.' },
      ],
    },
  },
)
