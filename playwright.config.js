import {defineConfig} from '@playwright/test';
export default defineConfig({testDir:'./browser-tests',timeout:35000,use:{baseURL:'http://127.0.0.1:4618',viewport:{width:1440,height:900}},webServer:{command:'npm run dev -- --port 4618 --strictPort --bypass-lock',url:'http://127.0.0.1:4618',reuseExistingServer:!process.env.CI}});
