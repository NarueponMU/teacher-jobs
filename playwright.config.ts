import { defineConfig, devices } from '@playwright/test';
export default defineConfig({
    testDir: './tests/e2e', fullyParallel: false, workers: 1, timeout: 90000,
    // The dev server builds a page the first time it is opened, which takes a busy machine more than the usual 5 s.
    expect: { timeout: 15000 },
    use: { baseURL: 'http://localhost:3100', trace: 'off', screenshot: 'off', video: 'off' },
    projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
    // CI tests the finished build, which is what visitors get; run `npm run build` first to do the same with CI=1.
    webServer: { command: process.env.CI ? 'node scripts/demo.mjs start' : 'npm run demo', url: 'http://localhost:3100/api/health', reuseExistingServer: false, timeout: 120000,
        env: { SQLITE_PATH: '.data/e2e.sqlite', PRIVATE_DOCUMENT_DIR: '.data/e2e-documents', NEXT_TELEMETRY_DISABLED: '1' } }
});
