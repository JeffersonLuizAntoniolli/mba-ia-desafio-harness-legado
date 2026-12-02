import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    env: { DATABASE_URL: 'postgresql://unused:unused@localhost:1/unit', AI_MODE: 'fake', NODE_ENV: 'test' },
    include: ['src/**/*.test.ts'],
  },
})
