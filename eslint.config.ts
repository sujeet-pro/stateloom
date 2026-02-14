import eslint from '@eslint/js';
import tseslint from 'typescript-eslint';

export default [
  eslint.configs.recommended,
  ...tseslint.configs.strictTypeChecked,
  ...tseslint.configs.stylisticTypeChecked,
  {
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname as string,
      },
    },
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-unsafe-assignment': 'error',
      '@typescript-eslint/no-unsafe-call': 'error',
      '@typescript-eslint/no-unsafe-member-access': 'error',
      '@typescript-eslint/no-unsafe-return': 'error',
      '@typescript-eslint/consistent-type-imports': [
        'error',
        { prefer: 'type-imports', fixStyle: 'inline-type-imports' },
      ],
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],

      // Prefer type over interface — compatible with Record<string, unknown> constraints
      '@typescript-eslint/consistent-type-definitions': ['error', 'type'],

      // No enums — use const objects + as const
      'no-restricted-syntax': [
        'error',
        {
          selector: 'TSEnumDeclaration',
          message:
            'Use `as const` objects instead of enums. See docs/contributing/coding-guidelines.',
        },
      ],
    },
  },
  {
    files: ['examples/angular/**/*.ts', 'packages/angular/**/*.ts'],
    rules: {
      '@typescript-eslint/no-extraneous-class': ['error', { allowWithDecorator: true }],
    },
  },
  {
    ignores: [
      '**/dist/**',
      '**/node_modules/**',
      '**/.turbo/**',
      '**/.next/**',
      '**/.angular/**',
      '**/.vite/**',
      '**/coverage/**',
      '**/out-tsc/**',
      'docs/**',
      'scripts/**',
      'temp/**',
      '**/next-env.d.ts',
      '**/svelte.config.js',
    ],
  },
] satisfies tseslint.ConfigArray;
