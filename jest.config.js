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
    '^.+\\.[jt]s$': ['ts-jest', {
      useESM: false,
      tsconfig: 'tsconfig.jest.json',
      diagnostics: { warnOnly: true }
    }]
  },
  
  "reporters": [
    "default",
    ["jest-summary-reporter" , {}
      // , {"failuresOnly": false}
    ]
  ],
  

  // 3) Tell jest to transform our problem package
  transformIgnorePatterns: [
    'node_modules/(?!superjson)/'
  ],

  // coverage (optional—adjust to your needs)
  collectCoverage: true,
  coverageDirectory: 'coverage',
  coverageReporters: ['text','lcov', "text-summary"],
  collectCoverageFrom: [
    'server/**/*.{js,ts}',
    '!server/index.{js,ts}',
    '!server/cli.{js,ts}',
    '!server/server.{js,ts}',
    '!server/helloworld.{js,ts}'
  ]
}
