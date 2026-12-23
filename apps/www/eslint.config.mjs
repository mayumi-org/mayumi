import path from 'node:path'
import { aiou } from '@aiou/eslint-config'

const cssConfigPath = path.resolve('app/globals.css')

export default await aiou(
  {
    stylistic: true,
    ssr: false,
    tailwindcss: { cssConfigPath },
    ignores: [
      '.next/**',
      'out/**',
      'build/**',
      'next-env.d.ts',
      'public/r/**',
    ],
  },
  {
    rules: {
      'e18e/prefer-timer-args': 'off',
      'import/consistent-type-specifier-style': 'off',
      'jsonc/sort-keys': 'off',
      'node/prefer-global/process': 'off',
      'perfectionist/sort-imports': 'off',
      'perfectionist/sort-named-exports': 'off',
      'perfectionist/sort-named-imports': 'off',
      'prefer-arrow-callback': 'off',
      'prefer-exponentiation-operator': 'off',
      'react-refresh/only-export-components': 'off',
      'test/prefer-lowercase-title': 'off',
      'ts/consistent-type-definitions': 'off',
    },
  },
  {
    files: ['registry/mayumi/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: [
                '@/app/**',
                '@/components/**',
                '@/lib/docs',
                '@/lib/docs-source',
              ],
            },
            {
              regex: '^(?:\\.{1,2}/)+(?:app|components)(?:/|$)',
            },
            {
              regex: '^(?:\\.{1,2}/)+lib/docs(?:-source)?(?:/|$)',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['registry/mayumi/**/*.test.{ts,tsx}', 'registry/mayumi/**/*.stories.{ts,tsx}'],
    rules: {
      'no-restricted-imports': 'off',
    },
  },
  {
    files: ['components/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@/lib/docs', '@/lib/docs-source'],
            },
            {
              regex: '^(?:\\.{1,2}/)+lib/docs(?:-source)?(?:/|$)',
            },
          ],
        },
      ],
    },
  },
)
