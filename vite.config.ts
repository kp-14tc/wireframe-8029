import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Link crawlers read the HTML before React runs. Keep non-hosted builds portable.
const host = process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL
const site = process.env.SITE_URL || (host && `https://${host}`)
const origin = site ? new URL(site).origin : ''

export default defineConfig({
  define: { 'import.meta.env.VERCEL': JSON.stringify(process.env.VERCEL === '1') },
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'social-preview-url',
      transformIndexHtml: (html) => html.replaceAll('__SITE_ORIGIN__', origin),
    },
  ],
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: 'react-runtime',
              test: /node_modules[\\/](?:react|react-dom|react-router|scheduler)[\\/]/,
            },
          ],
        },
      },
    },
  },
})
