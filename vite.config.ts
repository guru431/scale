import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  build: {
    rolldownOptions: {
      output: {
        // Keep the large snapshots separately cacheable, also on simultaneous cold starts.
        codeSplitting: { groups: [
          { name: 'events', test: /[\\/](history|early\.en|late\.en)\.ts$/, priority: 2 },
          { name: 'catalog', test: /src[\\/]data[\\/]/ },
        ] },
      },
    },
  },
  test: { include: ['src/**/*.test.ts'], testTimeout: 30_000 },
})
