import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'app.cadence.booking',
  appName: 'Cadence',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
};

export default config;
