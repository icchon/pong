module.exports = {
  env: {
    node: true,
    es2021: true,
    jest: true,
  },
  extends: ["eslint:recommended"],
  parser: "@typescript-eslint/parser",
  parserOptions: {
    ecmaVersion: 2021,
    sourceType: "module",
  },
  rules: {
    "no-unused-vars": "off",
    "no-mixed-spaces-and-tabs": "off",
    "no-irregular-whitespace": ["error", { skipComments: true }],
    "no-case-declarations": "warn",
  },
};