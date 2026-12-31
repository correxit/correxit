import js from '@eslint/js';
import jupyter from '@jupyter/eslint-plugin';
import stylistic from '@stylistic/eslint-plugin';
import { defineConfig, globalIgnores } from 'eslint/config';
import prettier from 'eslint-plugin-prettier/recommended';
import hooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import ts from 'typescript-eslint';

const source = ['src/**/*.{ts,tsx}', 'packages/contracts/src/**/*.ts'];
const unit = ['src/__tests__/**/*.{ts,tsx}'];
const playwright = ['ui-tests/{tests,scenes,performance}/**/*.ts'];
const browser = ['lite/brand/*.js'];
const node = ['site/*.mjs', 'eslint.config.mjs'];
const scripts = [...browser, ...node];

export default defineConfig(
  globalIgnores([
    '.pixi/',
    '.yarn/',
    '**/*.d.ts',
    // ESLint discovers JavaScript by default, including generated bundles.
    '**/*.{js,cjs,mjs}',
    ...scripts.map(pattern => '!' + pattern)
  ]),
  {
    extends: [js.configs.recommended, prettier],
    plugins: { '@stylistic': stylistic },
    rules: {
      '@stylistic/quotes': ['error', 'single', { avoidEscape: true }],
      '@stylistic/semi': 'error',
      curly: ['error', 'multi-or-nest', 'consistent'],
      eqeqeq: 'error',
      'prefer-arrow-callback': 'error'
    }
  },
  { files: browser, languageOptions: { globals: globals.browser } },
  { files: node, languageOptions: { globals: globals.node } },
  {
    files: [...source, ...playwright],
    extends: [ts.configs.recommended],
    rules: {
      // Core ESLint mistakes exported namespace members for unused writes.
      'no-useless-assignment': 'off',
      '@typescript-eslint/no-namespace': 'off',
      '@typescript-eslint/no-explicit-any': 'off',
      '@typescript-eslint/no-unused-vars': [
        'warn',
        {
          args: 'none',
          caughtErrors: 'none',
          ignoreRestSiblings: true,
          varsIgnorePattern: '^_'
        }
      ]
    }
  },
  {
    files: source,
    ignores: unit,
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname
      }
    },
    plugins: { 'react-hooks': hooks },
    rules: {
      '@typescript-eslint/naming-convention': [
        'error',
        {
          selector: 'interface',
          format: ['PascalCase'],
          custom: { regex: '^I[A-Z]', match: true }
        }
      ],
      'react-hooks/exhaustive-deps': 'error',
      'react-hooks/rules-of-hooks': 'error'
    }
  },
  {
    files: [...source, ...browser],
    ignores: unit,
    plugins: { jupyter },
    rules: {
      'jupyter/plugin-activation-args': 'error',
      'jupyter/require-signal-this-arg': 'error',
      'jupyter/token-format': 'error',
      'jupyter/no-translation-concatenation': 'error',
      'jupyter/no-dynamic-translation': 'error',
      'jupyter/incorrect-translator-usage': 'error'
    }
  },
  {
    files: [...unit, ...playwright],
    rules: {
      curly: 'off',
      '@typescript-eslint/no-require-imports': [
        'error',
        { allow: ['\\.json$'] }
      ]
    }
  },
  {
    // Playwright destructures the requested fixtures, even when none are used.
    files: ['ui-tests/tests/fixtures.ts'],
    rules: {
      'no-empty-pattern': ['error', { allowObjectPatternsAsParameters: true }]
    }
  },
  {
    // A cancelled Unlocker request yields no credentials.
    files: ['ui-tests/tests/{security,unlocker}-ui.spec.ts'],
    rules: { 'require-yield': 'off' }
  }
);
