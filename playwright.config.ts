import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: ".",
  testMatch: "design-lock.spec.ts",
  fullyParallel: true,
  workers: 1,
  retries: 0,
  timeout: 120_000,
  reporter: [["list"]],
  use: {
    baseURL: process.env.URL || "http://localhost:4173",
    colorScheme: "light",
    reducedMotion: "reduce",
    locale: "en-US",
    timezoneId: "UTC",
    trace: "off",
  },
  expect: {
    toHaveScreenshot: {
      maxDiffPixelRatio: 0.001,
      animations: "disabled",
    },
  },
});
