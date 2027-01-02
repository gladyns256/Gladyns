import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

/**
 * Renames `dist/index.html` -> `dist/app.html` after production builds so Vercel's
 * static filesystem does NOT intercept `/` before `vercel.json` bot rewrites run.
 * Bots (Googlebot, ChatGPT-User, OAI-SearchBot, GPTBot, ClaudeBot, WhatsApp) hit `/api/index`
 * at `/`, while human shoppers hit `/app.html` seamlessly.
 */
function renameStorefrontEntryPlugin() {
  return {
    name: 'rename-storefront-entry-for-vercel',
    closeBundle() {
      const distDir = path.resolve(__dirname, 'dist');
      const indexHtml = path.join(distDir, 'index.html');
      const appHtml = path.join(distDir, 'app.html');
      if (fs.existsSync(indexHtml)) {
        fs.copyFileSync(indexHtml, appHtml);
        fs.unlinkSync(indexHtml);
      }
    },
  };
}

export default defineConfig(() => {
  return {
    plugins: [react(), tailwindcss(), renameStorefrontEntryPlugin()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    build: {
      rollupOptions: {
        input: {
          main: path.resolve(__dirname, 'index.html'),
          admin: path.resolve(__dirname, 'admin.html'),
        },
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
