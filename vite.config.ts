import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

const rootDir = import.meta.dirname;

export default defineConfig(() => {
  return {
    base: './',
    build: {
      minify: 'esbuild',
      cssMinify: true,
      chunkSizeWarningLimit: 1200,
      rollupOptions: {
        input: path.resolve(rootDir, 'app.html'),
        output: {
          entryFileNames: 'assets/app.js',
          chunkFileNames: 'assets/[name].js',
          assetFileNames: 'assets/[name][extname]',
        },
      },
    },
    plugins: [
      react(),
      tailwindcss(),
      // Serve app.html for / in Vite dev server while root index.html holds
      // the compiled production bundle for GitHub Pages (main / root).
      {
        name: 'serve-app-html-in-dev',
        apply: 'serve',
        configureServer(server) {
          server.middlewares.use((req, _res, next) => {
            if (req.url === '/' || req.url === '/index.html') {
              req.url = '/app.html';
            }
            next();
          });
        },
      },
      // Prepares dist/ and syncs the compiled static site into repo root so
      // GitHub Pages works directly from branch `main` -> `/ (root)`.
      {
        name: 'sync-github-pages-root',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(rootDir, 'dist');
          const srcAssets = path.resolve(rootDir, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');

          if (!fs.existsSync(distDir)) {
            return;
          }

          // Rename dist/app.html -> dist/index.html
          const distAppHtml = path.join(distDir, 'app.html');
          const distIndexHtml = path.join(distDir, 'index.html');
          if (fs.existsSync(distAppHtml)) {
            fs.renameSync(distAppHtml, distIndexHtml);
          }

          if (fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }

          fs.writeFileSync(path.join(distDir, '.nojekyll'), '');
          if (fs.existsSync(distIndexHtml)) {
            fs.copyFileSync(distIndexHtml, path.join(distDir, '404.html'));
          }

          // Sync built production files to repo root for GitHub Pages `main / (root)`
          if (fs.existsSync(distIndexHtml)) {
            fs.copyFileSync(distIndexHtml, path.join(rootDir, 'index.html'));
            fs.copyFileSync(distIndexHtml, path.join(rootDir, '404.html'));
          }
          fs.writeFileSync(path.join(rootDir, '.nojekyll'), '');

          const distBundleAssets = path.join(distDir, 'assets');
          const rootBundleAssets = path.join(rootDir, 'assets');
          if (fs.existsSync(distBundleAssets)) {
            fs.rmSync(rootBundleAssets, {recursive: true, force: true});
            fs.cpSync(distBundleAssets, rootBundleAssets, {
              recursive: true,
              force: true,
            });
          }

          const distZip = path.join(distDir, 'madhu-kanan-erp-theme.zip');
          if (fs.existsSync(distZip)) {
            fs.copyFileSync(
              distZip,
              path.join(rootDir, 'madhu-kanan-erp-theme.zip')
            );
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(rootDir, '.'),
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
