// ESLint flat config used by MegaLinter (TYPESCRIPT_ES for .ts, TSX_ESLINT for .tsx).
// MegaLinter brings its own ESLint and plugins, so the TypeScript parser and plugin are
// loaded from its global modules (NODE_PATH), or from the project folders when run locally.
import { createRequire } from 'node:module';
import path from 'node:path';

const require = createRequire(import.meta.url);
const searchPaths = [
  process.cwd(),
  path.join(process.cwd(), 'frontend'),
  path.join(process.cwd(), 'backend'),
  ...(process.env.NODE_PATH ?? '').split(path.delimiter).filter(Boolean),
];
const load = (name) => require(require.resolve(name, { paths: searchPaths }));
const tsParser = load('@typescript-eslint/parser');
const tsPlugin = load('@typescript-eslint/eslint-plugin');

export default [
  {
    ignores: ['**/node_modules/**', '**/dist/**', '**/coverage/**', '**/playwright-report/**',
      '**/test-results/**', 'backend/prisma/migrations/**'],
  },
  {
    files: ['**/*.ts', '**/*.tsx'],
    languageOptions: {
      parser: tsParser,
      parserOptions: { ecmaVersion: 'latest', sourceType: 'module', ecmaFeatures: { jsx: true } },
    },
    plugins: { '@typescript-eslint': tsPlugin },
    linterOptions: { reportUnusedDisableDirectives: 'off' },
    rules: {
      // Potential bugs
      'no-unreachable': 'error',
      'no-fallthrough': 'error',
      'no-unsafe-finally': 'error',
      'no-unsafe-negation': 'error',
      'no-self-compare': 'error',
      'no-self-assign': 'error',
      'no-dupe-else-if': 'error',
      'no-duplicate-case': 'error',
      'no-cond-assign': 'error',
      'no-constant-condition': 'error',
      'no-constant-binary-expression': 'error',
      'no-ex-assign': 'error',
      'no-useless-catch': 'error',
      'no-async-promise-executor': 'error',
      'no-promise-executor-return': 'error',
      'no-throw-literal': 'error',
      'array-callback-return': 'error',
      eqeqeq: ['error', 'always'],

      // Maintainability
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
      '@typescript-eslint/no-explicit-any': 'error',
      'no-var': 'error',
      'prefer-const': 'error',
      complexity: ['error', 20],
      'max-depth': ['error', 4],
      'max-params': ['error', 5],
      'max-nested-callbacks': ['error', 4],

      // Shortcuts that coding agents often take
      // 1) empty catch blocks that silently swallow errors
      'no-empty': ['error', { allowEmptyCatch: false }],
      // 2) silencing the type checker instead of fixing the type error
      '@typescript-eslint/ban-ts-comment': ['error', { 'ts-ignore': true, 'ts-nocheck': true, 'ts-expect-error': 'allow-with-description' }],
      'no-restricted-syntax': ['error',
        // 3) focused or skipped tests (test.only, it.skip, describe.only …)
        {
          selector: "CallExpression[callee.type='MemberExpression'][callee.object.name=/^(test|it|describe)$/][callee.property.name=/^(only|skip|todo)$/]",
          message: 'Do not commit focused or skipped tests (.only / .skip / .todo).',
        },
        // 4) unfinished implementations left behind
        {
          selector: "ThrowStatement > NewExpression[callee.name='Error'] > Literal[value=/not implemented|todo/i]",
          message: 'Unfinished implementation: replace the "not implemented" stub with real code.',
        },
      ],
    },
  },
];
