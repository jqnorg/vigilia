import js from '@eslint/js';
import globals from 'globals';
import tseslint from 'typescript-eslint';

// Las reglas de arquitectura de CLAUDE.md, aplicadas por el linter.

const nadaDeMathRandom = {
  'no-restricted-properties': [
    'error',
    {
      object: 'Math',
      property: 'random',
      message: 'Regla 1: toda la aleatoriedad pasa por core/rng.ts.',
    },
  ],
};

export default tseslint.config(
  { ignores: ['dist/', 'node_modules/', 'test-results/', 'playwright-report/'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/*.ts', '**/*.js'],
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
    rules: nadaDeMathRandom,
  },
  {
    // Regla 4: guardado, input y resolución van siempre por platform/.
    files: ['src/**'],
    ignores: ['src/platform/**'],
    rules: {
      'no-restricted-globals': [
        'error',
        ...['localStorage', 'sessionStorage', 'indexedDB'].map((name) => ({
          name,
          message: 'Regla 4: el guardado pasa por platform/.',
        })),
      ],
      'no-restricted-syntax': [
        'error',
        {
          selector:
            "CallExpression[callee.property.name='addEventListener'][callee.object.name=/^(window|document)$/]",
          message: 'Regla 4: el input y la pantalla pasan por platform/.',
        },
        {
          selector: "MemberExpression[object.name='window'][property.name='localStorage']",
          message: 'Regla 4: el guardado pasa por platform/.',
        },
      ],
    },
  },
  {
    // Regla 2: la simulación y los generadores no conocen Phaser, Tone ni el DOM.
    // Regla 3: las decisiones viven en sim/; sim/ no importa de render/, audio/ ni platform/.
    // Va último porque en flat config las reglas se reemplazan, no se combinan.
    files: ['src/core/**', 'src/sim/**', 'src/gen/**', 'src/rules/**', 'src/workers/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            { name: 'phaser', message: 'Regla 2: sim/ y gen/ no importan Phaser.' },
            { name: 'tone', message: 'Regla 2: sim/ y gen/ no importan Tone.js.' },
          ],
          patterns: [
            { group: ['**/render/**', '@/render/**'], message: 'Regla 3: la simulación no depende del render.' },
            { group: ['**/audio/**', '@/audio/**'], message: 'Regla 3: la simulación no depende del audio.' },
            { group: ['**/platform/**', '@/platform/**'], message: 'Regla 2: la simulación no toca la plataforma.' },
          ],
        },
      ],
      'no-restricted-globals': [
        'error',
        ...['window', 'document', 'navigator', 'localStorage', 'sessionStorage', 'indexedDB', 'performance', 'requestAnimationFrame'].map(
          (name) => ({ name, message: 'Regla 2: sim/ y gen/ tienen que correr en Node.' }),
        ),
      ],
    },
  },
);
