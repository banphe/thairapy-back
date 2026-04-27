module.exports = {
  root: true,
  env: {
    es6: true,
    node: true,
  },
  extends: [
    "eslint:recommended",
  ],
  parserOptions: {
    ecmaVersion: 2020,
  },
  rules: {
    // Style
    "indent": ["error", 2],
    "quotes": ["error", "single"],
    "semi": ["error", "always"],
    "comma-dangle": ["error", "never"],
    
    // Best practices
    "no-unused-vars": ["warn", { "argsIgnorePattern": "^_" }],
    "no-console": "off", // Allowed in Cloud Functions
    "no-trailing-spaces": "error",
    "eol-last": ["error", "always"],
    
    // Naming conventions
    "camelcase": ["error", { "properties": "never" }],
    
    // Error prevention
    "no-var": "error",
    "prefer-const": "error",
    "no-duplicate-imports": "error"
  },
};
