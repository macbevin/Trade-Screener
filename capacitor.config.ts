import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.tradescreener.app',
  appName: 'Trade Screener',
  webDir: 'dist',
  server: {
    url: 'https://macbevin.github.io/Trade-Screener/',
    cleartext: false,
  },
};

export default config;
