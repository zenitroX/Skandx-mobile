// Unit tests for pure logic in src/lib (formatting, mapping, phone parsing).
module.exports = {
  testEnvironment: 'node',
  // roots + a relative pattern instead of '<rootDir>/src/**': on Windows the expanded rootDir
  // turns "\.claude" (worktrees live under .claude/worktrees) into a glob escape and matches nothing.
  roots: ['<rootDir>/src'],
  testMatch: ['**/*.test.ts'],
  moduleNameMapper: { '^@/(.*)$': '<rootDir>/src/$1' },
  transform: { '^.+\\.[jt]sx?$': 'babel-jest' },
};
