import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.tradescreener.app',
  appName: 'Trade Screener',
  webDir: 'dist',
  server: {
    url: 'https://desktop-mrv6if6.tail2b367e.ts.net:8443',
    cleartext: false,
  },
};

export default config;
