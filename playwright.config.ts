import {defineConfig} from "@playwright/test";
export default defineConfig({testDir:"./tests",testMatch:"**/*.spec.ts",workers:2,use:{baseURL:"http://127.0.0.1:3200",headless:true,launchOptions:{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE}},webServer:{command:"npm run start -- --hostname 127.0.0.1 --port 3200",url:"http://127.0.0.1:3200",timeout:90000,reuseExistingServer:!process.env.CI}});

