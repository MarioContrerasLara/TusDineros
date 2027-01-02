import js from '@eslint/js';
import reactHooks from 'eslint-plugin-react-hooks';
import { defineConfig, globalIgnores } from 'eslint/config';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default defineConfig(
  globalIgnores(['dist', '.wrangler', 'coverage', 'test-results', '.claude/worktrees']),
  js.configs.recommended,
  tseslint.configs.recommended,
  {
    files: ['src/web/**/*.{ts,tsx}'],
    languageOptions: { globals: globals.browser },
    plugins: { 'react-hooks': reactHooks },
    rules: reactHooks.configs.recommended.rules,
  },
  {
    // A text written straight into a screen would exist in one language only.
    files: ['src/web/**/*.tsx'],
    ignores: ['**/*.test.tsx'],
    rules: {
      'no-restricted-syntax': [
        'error',
        ...[
          'JSXText[value=/[A-Za-z]/]',
          'JSXExpressionContainer > Literal[value=/[A-Za-z]/]',
          'JSXAttribute[name.name=/^(aria-label|title|label|placeholder|alt|hint|error|text)$/] Literal[value=/[A-Za-z]/]',
        ].map((selector) => ({
          selector,
          message: 'Write this text in a texts.ts file, in both languages.',
        })),
      ],
    },
  },
  {
    // Financial rules must stay independent of Cloudflare and of the app.
    files: ['src/domain/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            'hono',
            'hono/*',
            'cloudflare:*',
            '@cloudflare/*',
            '**/server/**',
            '**/web/**',
          ],
        },
      ],
    },
  },
);