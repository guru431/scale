import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: { groups: [{ name: 'catalog', test: /src[\\/]data[\\/]/ }] },
      },
    },
  },
  test: { include: ['src/**/*.test.ts'], testTimeout: 30_000 },
})
