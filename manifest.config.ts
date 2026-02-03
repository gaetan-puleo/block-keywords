import { defineManifest } from '@crxjs/vite-plugin'
import pkg from './package.json'

export default defineManifest({
  manifest_version: 3,
  name: pkg.name,
  version: pkg.version,
  icons: {
    48: 'public/logo.png',
  },
  action: {
    default_icon: {
      48: 'public/logo.png',
    },
    default_popup: 'src/popup/index.html',
  },
  options_page: 'src/options/index.html',
  permissions: [
    'storage',
  ],
  content_scripts: [
    {
      js: ['src/content/global.ts'],
      matches: ['http://*/*', 'https://*/*'],
    },
    {
      js: ['src/content/reddit.ts'],
      matches: ['https://*.reddit.com/*'],
    },
    {
      js: ['src/content/youtube.ts'],
      matches: ['https://*.youtube.com/*'],
    },
  ],
})
