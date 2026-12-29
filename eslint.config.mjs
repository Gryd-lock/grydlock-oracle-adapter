import js from '@eslint/js';
import tseslint from 'typescript-eslint';

export default tseslint.config(js.configs.recommended, ...tseslint.configs.recommended, {
  ignores: [
    'examples/browser/bundle.js',
    'dist/**',
    'docs/**',
    'node_modules/**',
    'coverage/**',
    'commitlint.config.js',
  ],
});
