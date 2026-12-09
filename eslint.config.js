// Minimal flat config. Run `npm run lint` after `npm install`.
export default [
  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    rules: {
      'no-unused-vars': 'off',
      'no-undef': 'off',
    },
  },
  { ignores: ['dist/**', 'node_modules/**', 'android-app/**', 'server-data/**'] },
]
