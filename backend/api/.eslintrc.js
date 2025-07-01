module.exports = {
  env: {
    node: true,
    es2021: true,
    jest: true,
  },
  extends: ['eslint:recommended'],
  parser: '@typescript-eslint/parser',
  rules: {
    'no-unused-vars': ['warn', { 'args': 'none' }],
    'no-console': 'off',
    'semi': ['error', 'always'],
    'quotes': ['error', 'double']
  }
};
