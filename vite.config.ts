import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'path'

/**
 * Opus: the Content-Security-Policy is injected into the production build only.
 * Kiro's original index.html carried it as a static meta tag, which blocks the
 * inline React-refresh preamble that @vitejs/plugin-react needs in `vite dev`.
 * The shipped policy is unchanged in spirit and stricter in scope.
 */
const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
].join('; ')

function cspPlugin(): Plugin {
  return {
    name: 'tremor-lab-csp',
    apply: 'build',
    transformIndexHtml(html) {
      return html.replace('<meta charset="UTF-8" />', `<meta charset="UTF-8" />\n    <meta http-equiv="Content-Security-Policy" content="${CSP}" />`)
    },
  }
}

export default defineConfig({
  plugins: [react(), cspPlugin()],
  resolve: {
    alias: {
      '@engine': resolve(__dirname, 'src/engine'),
      '@dom': resolve(__dirname, 'src/dom'),
      '@ui': resolve(__dirname, 'src/ui'),
    },
  },
  build: {
    target: 'es2022',
    assetsInlineLimit: 0, // keep fonts as files so font-src 'self' covers them
  },
})
