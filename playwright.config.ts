import { defineConfig, devices } from "@playwright/test";
const launchOptions = { executablePath: process.env.CHROME || undefined, args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] };
export default defineConfig({
  testDir: "tests", timeout: 60_000, workers: 1,
  webServer: { command: "npm run build && npm run preview -- --port 4173", url: "http://localhost:4173", reuseExistingServer: true, timeout: 120_000 },
  use: { baseURL: "http://localhost:4173", launchOptions },
  projects: [
    { name: "laptop", use: { viewport: { width: 1366, height: 768 } } },
    { name: "phone", use: { ...devices["Pixel 7"], launchOptions } },
  ],
});
