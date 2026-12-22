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
  collectCoverageFrom: ["**/*.(t|j)s", "!**/*.module.ts", "!main.ts", "!instrument.ts"],
  coverageDirectory: "../coverage",
  testEnvironment: "node",
};
