import { defineConfig, devices } from "@playwright/test";

// Serves the production build under the GitHub Pages sub-path to catch base-path bugs.
const BASE = "/All-Lending-Club/";

export default defineConfig({
  testDir: "e2e",
  timeout: 60_000,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["list"]] : "list",
  use: { baseURL: `http://localhost:4173${BASE}`, trace: "retain-on-failure" },
  webServer: {
    command: `npx vite preview --port 4173 --strictPort --base ${BASE}`,
    url: `http://localhost:4173${BASE}`,
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } },
    { name: "mobile", use: { ...devices["Pixel 5"], viewport: { width: 390, height: 844 } } },
  ],
});
