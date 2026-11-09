import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from 'tailwindcss';
import autoprefixer from 'autoprefixer';
import tailwindConfig from './tailwind.config.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function resolveSchedulerAlias(): Record<string, string> {
  try {
    const reactDomEntry = path.resolve(__dirname, 'node_modules/react-dom');
    const stat = fs.lstatSync(reactDomEntry);
    if (stat.isSymbolicLink()) {
      const target = fs.readlinkSync(reactDomEntry);
      const schedulerPath = path.resolve(path.dirname(reactDomEntry), target, '../scheduler');
      if (fs.existsSync(schedulerPath)) {
        return { scheduler: schedulerPath };
      }
    }
  } catch {
    // Fallback to default resolution outside sandboxed environments
  }
  return {};
}

export default defineConfig({
  plugins: [react()],
  css: {
    postcss: {
      plugins: [tailwindcss(tailwindConfig), autoprefixer()],
    },
  },
  resolve: {
    alias: {
      ...resolveSchedulerAlias(),
      '@matjary/money': path.resolve(__dirname, '../../packages/money/src/index.ts'),
      '@matjary/eg-geo': path.resolve(__dirname, '../../packages/eg-geo/src/index.ts'),
      '@matjary/i18n': path.resolve(__dirname, '../../packages/i18n/src/index.ts'),
      '@matjary/schemas': path.resolve(__dirname, '../../packages/schemas/src/index.ts'),
      '@matjary/themes': path.resolve(__dirname, '../../packages/themes/src/index.ts'),
      '@matjary/ui': path.resolve(__dirname, '../../packages/ui/src/index.ts'),
    },
  },
  build: {
    chunkSizeWarningLimit: 800,
  },
  server: {
    port: 5173,
  },
});
