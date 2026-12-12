import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import { defineConfig, Plugin } from 'vite';
import express from 'express';
import { apiRouter } from './src/server/api.ts';
import {
  getAllIndexableRoutesAsync,
  injectRouteSeoHtmlAsync,
} from './src/server/seoHtmlInjector.ts';
import { generateRobotsTxt, generateSitemapXml } from './src/server/sitemapGenerator.ts';
import { generateAiCatalogJson, generateLlmsTxt } from './src/server/agenticGenerator.ts';
import { LOCATION_REDIRECT_MAP, ROUTE_ALIASES } from './src/config/seoPages.ts';

const CANONICAL_301_REDIRECTS: Record<string, string> = {
  ...ROUTE_ALIASES,
  ...LOCATION_REDIRECT_MAP,
  '/global-reach': '/about',
};

function expressApiPlugin(): Plugin {
  return {
    name: 'express-api-plugin',
    configureServer(server) {
      const app = express();
      app.use(express.json({ limit: '10mb' }));
      app.use(express.urlencoded({ extended: true, limit: '10mb' }));
      app.use('/', apiRouter);

      // Canonical 301 alias consolidation (matches server.ts)
      server.middlewares.use((req, res, next) => {
        if (req.method === 'GET' && req.url) {
          const [rawPath, rawQuery] = req.url.split('?');
          const cleanPath = (rawPath || '/').replace(/\/+$/, '') || '/';
          const redirectTarget = CANONICAL_301_REDIRECTS[cleanPath];
          if (redirectTarget && redirectTarget !== cleanPath) {
            res.statusCode = 301;
            res.setHeader('Location', rawQuery ? `${redirectTarget}?${rawQuery}` : redirectTarget);
            res.end();
            return;
          }
        }
        next();
      });

      // Dynamic robots.txt and sitemap.xml in dev mode
      server.middlewares.use('/robots.txt', (req, res) => {
        const host = req.headers.host || 'localhost:3000';
        res.setHeader('Content-Type', 'text/plain; charset=utf-8');
        res.end(generateRobotsTxt(`http://${host}`));
      });

      server.middlewares.use('/sitemap.xml', async (req, res) => {
        const host = req.headers.host || 'localhost:3000';
        try {
          const xml = await generateSitemapXml(`http://${host}`);
          res.setHeader('Content-Type', 'application/xml; charset=utf-8');
          res.end(xml);
        } catch {
          res.statusCode = 500;
          res.end('<!-- Error generating sitemap -->');
        }
      });

      // Dynamic llms.txt and ai-catalog.json in dev mode
      server.middlewares.use('/llms.txt', (req, res) => {
        const host = req.headers.host || 'localhost:3000';
        res.setHeader('Content-Type', 'text/plain; charset=utf-8');
        res.setHeader('Cache-Control', 'public, max-age=3600');
        res.end(generateLlmsTxt(`http://${host}`));
      });

      server.middlewares.use('/ai-catalog.json', async (req, res) => {
        const host = req.headers.host || 'localhost:3000';
        try {
          const catalog = await generateAiCatalogJson(`http://${host}`);
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.setHeader('Cache-Control', 'public, max-age=3600');
          res.end(JSON.stringify(catalog, null, 2));
        } catch {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(JSON.stringify({ error: 'Unable to generate AI catalog' }));
        }
      });

      // Serve static assets directly from public with long-lived Cache-Control for media
      const staticMediaHeaders = (res: any, filePath: string) => {
        if (/\.(webp|avif|jpg|jpeg|png|gif|svg|ico|woff|woff2|mp4|webm)$/i.test(filePath)) {
          res.setHeader('Cache-Control', 'public, max-age=31536000, stale-while-revalidate=86400');
        }
      };
      server.middlewares.use(
        '/slides',
        express.static(path.resolve(__dirname, 'public/slides'), { maxAge: '365d', setHeaders: staticMediaHeaders }) as any
      );
      server.middlewares.use(
        express.static(path.resolve(__dirname, 'public'), { index: false, maxAge: '365d', setHeaders: staticMediaHeaders }) as any
      );

      server.middlewares.use('/api', (req, res, next) => {
        if (!(req.url || '').startsWith('/promotional-media/')) {
          res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
          res.setHeader('Pragma', 'no-cache');
        }
        app(req as any, res as any, (err: any) => {
          if (err) {
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: err.message || 'Internal server error' }));
            return;
          }
          // Never fall through to HTML fallback for API routes
          res.statusCode = 404;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: `Not found: ${req.url}` }));
        });
      });
    },
    async transformIndexHtml(html, ctx) {
      // During vite build, closeBundle handles multi-page HTML pre-rendering cleanly
      if (ctx.bundle) return html;
      const reqUrl = ctx.originalUrl || ctx.path || '/';
      return injectRouteSeoHtmlAsync(html, reqUrl);
    },
    async closeBundle() {
      const distDir = path.resolve(__dirname, 'dist');
      const templatePath = path.join(distDir, 'index.html');
      if (!fs.existsSync(templatePath)) return;

      try {
        const baseTemplate = fs.readFileSync(templatePath, 'utf-8');
        const routes = await getAllIndexableRoutesAsync();

        for (const route of routes) {
          const rendered = await injectRouteSeoHtmlAsync(
            baseTemplate,
            route,
            'https://www.srifabric.com'
          );
          if (route === '/') {
            fs.writeFileSync(templatePath, rendered, 'utf-8');
          } else {
            const safeSegments = route
              .replace(/^\/+|\/+$/g, '')
              .split('/')
              .filter((s) => s && s !== '..' && s !== '.');
            if (safeSegments.length === 0) continue;
            const outDir = path.join(distDir, ...safeSegments);
            fs.mkdirSync(outDir, { recursive: true });
            fs.writeFileSync(path.join(outDir, 'index.html'), rendered, 'utf-8');
          }
        }

        // Keep static sitemap.xml in public/ and dist/ synced with all live routes
        const sitemapXml = await generateSitemapXml('https://www.srifabric.com');
        fs.writeFileSync(path.join(distDir, 'sitemap.xml'), sitemapXml, 'utf-8');
        const publicSitemapPath = path.resolve(__dirname, 'public', 'sitemap.xml');
        if (fs.existsSync(path.dirname(publicSitemapPath))) {
          fs.writeFileSync(publicSitemapPath, sitemapXml, 'utf-8');
        }
      } catch (err) {
        console.warn('Multi-page SEO pre-render notice:', err);
      }
    },
  };
}

export default defineConfig(() => {
  return {
    plugins: [react(), tailwindcss(), expressApiPlugin()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    build: {
      chunkSizeWarningLimit: 800,
      cssCodeSplit: true,
      minify: 'esbuild',
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('node_modules')) {
              if (/\/node_modules\/(react|react-dom|scheduler)\//.test(id)) {
                return 'vendor-react';
              }
              if (id.includes('/node_modules/lucide-react/')) {
                return 'vendor-lucide';
              }
              if (id.includes('/node_modules/xlsx/')) {
                return 'vendor-xlsx';
              }
            }
          },
        },
      },
    },
    server: {
      port: 3000,
      host: '0.0.0.0',
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});

