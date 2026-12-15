import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: '.',
  outputDir: '../../test-results/sidebar',
  use: { actionTimeout: 5000 },
})
