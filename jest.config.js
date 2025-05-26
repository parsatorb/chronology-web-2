// jest.config.js
module.exports = {
  rootDir: '.',
  testEnvironment: 'node',

  // 1) Recognize both .js and .ts modules/tests
  moduleFileExtensions: ['ts','js','json','node'],
  testMatch: [
    '<rootDir>/tests/**/*.(test|spec).{js,ts}'
  ],


  moduleNameMapper: {
    // Handle module paths for TypeScript
    '^@server/(.*)$': '<rootDir>/server/$1',
    '^@/(.*)$': '<rootDir>/src/$1'
  },

  // 2) Run ts-jest on both .ts *and* .js so you don’t need babel
  transform: {
    '^.+\\.[jt]s$': 'ts-jest'
  },

  globals: {
    'ts-jest': {
      // let TS compile your JS files without errors
      tsconfig: {
        allowJs: true
      },
      // optional: only warn on type errors in tests
      diagnostics: { warnOnly: true }
    }
  },

  // coverage (optional—adjust to your needs)
  collectCoverage: true,
  coverageDirectory: 'coverage',
  coverageReporters: ['text','lcov'],
  collectCoverageFrom: [
    'server/**/*.{js,ts}',
    '!server/index.{js,ts}',
    '!server/cli.{js,ts}',
    '!server/server.{js,ts}',
    '!server/helloworld.{js,ts}'
  ]
}
