/** @type {import('ts-jest').JestConfigWithTsJest} */
module.exports = {
  moduleFileExtensions: ["js", "json", "ts"],
  rootDir: "src",
  testRegex: ".*\\.spec\\.ts$",
  transform: {
    "^.+\\.ts$": [
      "ts-jest",
      {
        tsconfig: "<rootDir>/../tsconfig.json",
        isolatedModules: true,
      },
    ],
  },
  moduleNameMapper: {
    "^@repo/types$": "<rootDir>/../../../packages/types/src/index.ts",
    "^@nestjs/schedule$": "<rootDir>/../test/mocks/nestjs-schedule.ts",
  },
  collectCoverageFrom: [
    "**/*.(t|j)s",
    "!**/*.module.ts",
    "!**/*.controller.ts",
    "!**/*.dto.ts",
    "!**/dto/**",
    "!**/*.decorator.ts",
    "!**/*.constants.ts",
    "!**/*.types.ts",
    "!**/jwt.strategy.ts",
    "!main.ts",
    "!instrument.ts",
  ],
  coverageDirectory: "../coverage",
  coverageThreshold: {
    // Floor to catch large regressions (e.g. tests deleted).
    global: { statements: 22, branches: 15, functions: 15, lines: 22 },
    // Critical path — locked at full coverage.
    "**/refund.util.ts": { statements: 100, branches: 100, functions: 100, lines: 100 },
    "**/ownership.util.ts": { statements: 100, branches: 100, functions: 100, lines: 100 },
    "**/roles.guard.ts": { statements: 100, branches: 90, functions: 100, lines: 100 },
  },
  testEnvironment: "node",
};
