import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.tradescreener.app',
  appName: 'Trade Screener',
  webDir: 'dist',
  server: {
    url: 'https://trade-screener.mttalpharadar.workers.dev/',
    cleartext: false,
  },
};

export default config;
