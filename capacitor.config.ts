import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.logos.gezhi',
  appName: '格致 · Logos',
  webDir: 'dist',
  android: {
    allowMixedContent: true,
    backgroundColor: '#F9F7F2',
  },
  plugins: {
    CapacitorHttp: {
      enabled: true,
    },
    StatusBar: {
      overlaysWebView: false,
      style: 'DARK',
      backgroundColor: '#F9F7F2',
    },
  },
};

export default config;
