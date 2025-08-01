module.exports = {
    extends: ['eslint:recommended'],
    ignorePatterns: ['**/node_modules', '**/dist', '**/build', '**/package-lock.json'],
    rules: {
        'no-unused-vars': 'off',
        'no-undef': 'off',
        'no-console': [process.env.CI ? 'error' : 'warn', { allow: ['warn', 'error', 'info'] }]
    }
}
