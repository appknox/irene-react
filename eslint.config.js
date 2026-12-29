import js from '@eslint/js';
import stylistic from '@stylistic/eslint-plugin';
import betterTailwind from 'eslint-plugin-better-tailwindcss';
import { getDefaultSelectors } from 'eslint-plugin-better-tailwindcss/api/defaults';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import prettierRecommended from 'eslint-plugin-prettier/recommended';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import sonarjs from 'eslint-plugin-sonarjs';
import { defineConfig, globalIgnores } from 'eslint/config';
import globals from 'globals';
import tseslint from 'typescript-eslint';

// The vendored Ember app's rules, scoped to its folder.
import { IRENE_IGNORES, ireneConfigs } from './eslint/configs/irene.js';
// Custom rules
import jsxSiblingBlankLine from './eslint/rules/jsx-sibling-blank-line.js';
import maxComponentLines from './eslint/rules/max-component-lines.js';
import noConditionalMessageId from './eslint/rules/no-conditional-message-id.js';

/*
  A component that hands classes to a part of itself takes them in an object
  prop, as `labelProps={{ className: '...' }}`. The plugin reads class and
  className attributes alone, so those lists are neither wrapped nor checked
  until the shape is named here.
*/
const CLASSNAME_IN_PROPS_OBJECT = [
  {
    kind: 'attribute',
    name: '.*Props$',
    match: [{ type: 'objectValues', path: '^className$' }],
  },
];

/* Everything this repo owns; the Ember app is linted by the block at the end. */
const REACT_FILES = [
  '{apps/dashboard,packages,deploy,eslint,prettier,types}/**/*.{js,ts,tsx}',
  '*.{js,ts,tsx}',
];

const REACT_TSX = ['{apps/dashboard,packages}/**/*.tsx'];

const MULTILINE_STATEMENTS = [
  'multiline-const',
  'multiline-let',
  'multiline-var',
  'multiline-using',
  'multiline-expression',
  'multiline-export',
  'multiline-type',
  'multiline-return',
];

export default defineConfig([
  /* The Ember app's own ignores; the rest of its .eslintignore is covered above. */
  globalIgnores([
    '**/dist',
    '**/embed-dist',
    'apps/dashboard/public',
    '**/coverage',
    '**/.turbo',
    '**/routeTree.gen.ts',
    // Written by scripts/generate.ts, which emits JSON string literals.
    'packages/translations/src/generated',
    ...IRENE_IGNORES,
  ]),

  {
    files: REACT_FILES,
    extends: [js.configs.recommended, tseslint.configs.recommended],
    languageOptions: {
      ecmaVersion: 2022,
      globals: globals.browser,
    },
    plugins: {
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
      'better-tailwindcss': betterTailwind,
      '@stylistic': stylistic,
    },

    settings: {
      'better-tailwindcss': {
        entryPoint: 'packages/ui/styles/index.css',
        selectors: [...getDefaultSelectors(), ...CLASSNAME_IN_PROPS_OBJECT],
      },
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      curly: ['error', 'all'],
      'nonblock-statement-body-position': ['error', 'below'],
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
      // Runtime namespaces stay banned; `declare global` augmentations of library types are allowed.
      '@typescript-eslint/no-namespace': ['error', { allowDeclarations: true }],
      '@stylistic/padding-line-between-statements': [
        'error',
        { blankLine: 'always', prev: '*', next: 'return' },
        { blankLine: 'always', prev: ['block', 'block-like'], next: '*' },
        { blankLine: 'always', prev: '*', next: ['block', 'block-like'] },
        // A statement spanning several lines gets a blank line on both sides.
        { blankLine: 'always', prev: MULTILINE_STATEMENTS, next: '*' },
        { blankLine: 'always', prev: '*', next: MULTILINE_STATEMENTS },
      ],
      // `@ui/*` and `@api/*` are path aliases for package internals. An app
      // reaching for them bypasses the exports map and pulls in more than it asked for.
      /*
        Arbitrary values bypass the design system. A colour, radius, shadow or
        spacing written inline is invisible to the token set, so the week the
        palette lands it has to be found by hand rather than changed in one
        file. Add a token instead.
      */
      /*
        A class list longer than the line is read by scrolling, and its diff
        shows the whole list rather than the state that changed. Wrapped by
        variant group, both read at a glance. Autofixable, so it costs nothing.
      */
      'better-tailwindcss/enforce-consistent-line-wrapping': [
        'error',
        { printWidth: 100, group: 'newLine', preferSingleLine: true, strictness: 'loose' },
      ],

      'better-tailwindcss/no-restricted-classes': [
        'error',
        {
          restrict: [
            /*
              Colours and shadows, off for now. Turn this back on once the
              design team's palette lands — until then components sometimes
              need a value the provisional token set has no name for.

              (^|:) so an arbitrary variant like has-[>svg]: is not mistaken
              for an arbitrary value.
            */
            // {
            //   pattern: String.raw`(^|:)(bg|text|border|ring|outline|divide|fill|stroke|shadow|from|via|to|accent|caret|decoration)-\[`,
            //   message: 'Hardcoded value. Use a token from packages/ui/styles/theme.css.',
            // },
            {
              // (?!var\() lets a class reference a runtime custom property,
              // like the values Radix sets on a popover.
              pattern: String.raw`(^|:)rounded(-(s|e|t|r|b|l|ss|se|ee|es|tl|tr|br|bl))?-\[(?!var\()`,
              message: 'Hardcoded radius. Use rounded-xs through rounded-2xl, or rounded-full.',
            },
            {
              // Only the rhythm is held to the scale. A size, a limit or an offset is
              // set against the viewport, the content or a percentage, none of which
              // the scale can express, so those take an arbitrary value instead.
              pattern: String.raw`(^|:)(p|px|py|pt|pr|pb|pl|ps|pe|m|mx|my|mt|mr|mb|ml|ms|me|gap|gap-x|gap-y|space-x|space-y)-\[(?!var\()`,
              message:
                'Hardcoded spacing. The scale is driven by --spacing; add a token if none fits.',
            },
            {
              pattern: String.raw`(^|:)(text|leading|tracking|font)-\[(?!var\()`,
              message: 'Hardcoded type value. Use the --text-* and --font-weight-* tokens.',
            },
          ],
        },
      ],

      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@ui/*', '@api/*', '@config/*'],
              message:
                'Apps import package subpaths (@irene/ui/...). @ui, @api and @config are for package internals.',
            },
          ],
        },
      ],
    },
  },

  /*
    The accessibility half of the Sonar way profile. SonarQube implements those
    thirty rules itself; eslint-plugin-sonarjs does not carry them, so without
    this block they are reported in the IDE and nowhere else.
  */
  {
    files: REACT_TSX,
    extends: [jsxA11y.flatConfigs.recommended],
    rules: {
      /*
        Eight forms focus their first field on open, which irene does too. The
        rule cannot tell that case from a field focused in the middle of a
        page, and dropping the behaviour is a product decision rather than a
        lint fix, so it is recorded as a gap in DESIGN-DECISIONS.md instead.
      */
      'jsx-a11y/no-autofocus': 'off',
    },
  },

  /*
    SonarQube's own analyser for TypeScript, so what the SonarQube IDE
    extension reports is what this task reports. The plugin's `recommended`
    set is the Sonar way quality profile for the rules it implements, plus
    five test-quality rules Sonar way leaves out.

    The remaining Sonar way rules are not here because SonarQube delegates
    them to core ESLint and typescript-eslint, which are extended above.
  */
  {
    files: REACT_FILES,
    extends: [sonarjs.configs.recommended],
  },

  {
    // The rules written for this repo, in eslint/rules.
    files: REACT_FILES,
    plugins: {
      irene: {
        rules: {
          'jsx-sibling-blank-line': jsxSiblingBlankLine,
          'max-component-lines': maxComponentLines,
          'no-conditional-message-id': noConditionalMessageId,
        },
      },
    },

    rules: {
      // Element children written on their own lines read as one block without a blank line between them.
      'irene/jsx-sibling-blank-line': 'error',

      // A message id chosen by a ternary hides both ids from the reader and the extractor.
      'irene/no-conditional-message-id': 'error',
    },
  },

  {
    // A component past 350 lines of code does too much; the error says how to split it.
    files: REACT_TSX,
    ignores: ['**/*.test.tsx', '**/*.stories.tsx'],
    rules: { 'irene/max-component-lines': ['error', { max: 350 }] },
  },

  {
    // Package internals are the one place those aliases belong.
    files: ['packages/**/*.{ts,tsx}'],
    rules: { 'no-restricted-imports': 'off' },
  },

  {
    // The express server that serves the built app runs on Node and uses require().
    files: ['deploy/server/**/*.js'],
    languageOptions: { sourceType: 'commonjs', globals: globals.node },
    rules: { '@typescript-eslint/no-require-imports': 'off' },
  },

  {
    // Last, because it switches off the rules Prettier owns. `curly` is one of
    // them and goes back on: Prettier neither adds nor removes braces.
    files: REACT_FILES,
    extends: [prettierRecommended],
    rules: { curly: ['error', 'all'] },
  },

  ...ireneConfigs(),
]);
