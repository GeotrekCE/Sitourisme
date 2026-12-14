'use strict';

const globals = require('globals');

module.exports = [
  { ignores: ['frontend/**', 'public/**', 'var/**', 'config/env/local.js'] },
  {
    files: ['**/*.js'],
    languageOptions: {
      sourceType: 'commonjs',
      globals: globals.node
    },
    rules: {
      'no-undef': 'error',
      'no-unreachable': 'error'
    }
  }
];
