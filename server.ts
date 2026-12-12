import express from 'express';
import compression from 'compression';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { apiRouter } from './src/server/api.ts';
import { generateRobotsTxt, generateSitemapXml } from './src/server/sitemapGenerator.ts';
import { generateAiCatalogJson, generateLlmsTxt } from './src/server/agenticGenerator.ts';
import { injectRouteSeoHtmlWithStatusAsync } from './src/server/seoHtmlInjector.ts';
import { LOCATION_REDIRECT_MAP, ROUTE_ALIASES } from './src/config/seoPages.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

// Enable reverse proxy trust (Render / Cloudflare / Nginx load balancers)
app.set('trust proxy', 1);

// 1. Enterprise GZIP & Deflate Compression (Reduces HTML, JS, CSS payloads by up to 70%)
app.use(
  compression({
    level: 6,
    threshold: 1024,
    filter: (req, res) => {
      if (req.headers['x-no-compression']) return false;
      return compression.filter(req, res);
    },
  })
);

// 2. Canonical HTTPS & Host Normalization Middleware
// Enforces one single canonical domain (https://www.srifabric.com) across all devices and browsers
app.use((req, res, next) => {
  const host = (req.headers['x-forwarded-host'] || req.headers.host || '').toString().toLowerCase();
  const proto = (req.headers['x-forwarded-proto'] || req.protocol || 'http').toString().toLowerCase();
  const isLocal =
    host.includes('localhost') ||
    host.includes('127.0.0.1') ||
    host.includes('0.0.0.0') ||
    host.includes('run.app'); // Allow dev & staging Cloud Run previews without redirect loop

  if (!isLocal) {
    const isApex = host === 'srifabric.com' || host === 'srifabrics.com';
    const isNonWww = host.startsWith('srifabric.') || host.startsWith('srifabrics.');
    const isHttp = proto === 'http';

    if (isHttp || isApex || isNonWww) {
      return res.redirect(301, `https://www.srifabric.com${req.originalUrl || req.url}`);
    }
  }

  next();
});

// 3. Enterprise Cybersecurity & TLS Headers
app.use((_req, res, next) => {
  // Enforce HSTS for 1 year with includeSubDomains & preload to eliminate SSL protocol downgrade errors
  res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  next();
});

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// 4. Mount API router with strict no-cache to safeguard real-time inquiries, leads & admin data
app.use(
  '/api',
  (req, res, next) => {
    if (!req.path.startsWith('/promotional-media/')) {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
    }
    next();
  },
  apiRouter
);

// 5. Technical SEO: Serve dynamic robots.txt and sitemap.xml
app.get('/robots.txt', (req, res) => {
  const protocol = req.headers['x-forwarded-proto'] || req.protocol || 'https';
  const host = req.headers['x-forwarded-host'] || req.headers.host || 'www.srifabric.com';
  const baseUrl = `${protocol}://${host}`;
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=86400');
  res.send(generateRobotsTxt(baseUrl));
});

app.get('/sitemap.xml', async (req, res) => {
  const protocol = req.headers['x-forwarded-proto'] || req.protocol || 'https';
  const host = req.headers['x-forwarded-host'] || req.headers.host || 'www.srifabric.com';
  const baseUrl = `${protocol}://${host}`;
  try {
    const xml = await generateSitemapXml(baseUrl);
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(xml);
  } catch (err: any) {
    res.status(500).send('<!-- Error generating sitemap -->');
  }
});

// 5B. Agentic Browsing: Serve verified llms.txt and ai-catalog.json
app.get('/llms.txt', (req, res) => {
  const protocol = req.headers['x-forwarded-proto'] || req.protocol || 'https';
  const host = req.headers['x-forwarded-host'] || req.headers.host || 'www.srifabric.com';
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=3600, stale-while-revalidate=86400');
  res.send(generateLlmsTxt(`${protocol}://${host}`));
});

app.get('/ai-catalog.json', async (req, res) => {
  const protocol = req.headers['x-forwarded-proto'] || req.protocol || 'https';
  const host = req.headers['x-forwarded-host'] || req.headers.host || 'www.srifabric.com';
  try {
    const catalog = await generateAiCatalogJson(`${protocol}://${host}`);
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600, stale-while-revalidate=86400');
    res.json(catalog);
  } catch {
    res.status(500).json({ error: 'Unable to generate AI catalog' });
  }
});

// 6. Production High-Speed Static Caching
const LONG_LIVED_EXT_RE = /\.(webp|avif|jpg|jpeg|png|gif|svg|ico|woff|woff2|ttf|otf|mp4|webm|js|css|mjs)$/i;

function applyStaticCacheHeaders(res: express.Response, filePath: string) {
  if (filePath.endsWith('.html')) {
    res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
  } else if (filePath.endsWith('.webmanifest') || filePath.endsWith('.xml') || filePath.endsWith('.txt') || filePath.endsWith('.json')) {
    res.setHeader('Cache-Control', 'public, max-age=3600, stale-while-revalidate=86400');
  } else if (LONG_LIVED_EXT_RE.test(filePath)) {
    res.setHeader('Cache-Control', 'public, max-age=31536000, stale-while-revalidate=86400');
  }
}

// Hashed Vite production assets (/assets/*.js, /assets/*.css) are immutable
app.use(
  '/assets',
  express.static(path.join(__dirname, 'dist', 'assets'), {
    maxAge: '365d',
    immutable: true,
  })
);

// Static media and public files (index: false ensures / always goes through multi-page SEO HTML injection)
app.use(
  express.static(path.join(__dirname, 'public'), {
    maxAge: '365d',
    index: false,
    setHeaders: applyStaticCacheHeaders,
  })
);

app.use(
  express.static(path.join(__dirname, 'dist'), {
    maxAge: '365d',
    index: false,
    setHeaders: applyStaticCacheHeaders,
  })
);

// Cache compiled HTML shell in memory for ultra-fast route-specific SEO injection
const distIndexPath = path.join(__dirname, 'dist', 'index.html');
let cachedIndexHtml: string | null = null;
function getIndexHtmlTemplate(): string {
  if (!cachedIndexHtml) {
    cachedIndexHtml = fs.readFileSync(distIndexPath, 'utf-8');
  }
  return cachedIndexHtml;
}

// Multi-page SEO HTML Delivery + 301 Canonical Alias Consolidation for every public route
const CANONICAL_301_REDIRECTS: Record<string, string> = {
  ...ROUTE_ALIASES,
  ...LOCATION_REDIRECT_MAP,
  '/global-reach': '/about',
};

app.get('*', async (req, res) => {
  const cleanPath = (req.path || '/').replace(/\/+$/, '') || '/';
  const redirectTarget = CANONICAL_301_REDIRECTS[cleanPath];
  if (redirectTarget && redirectTarget !== cleanPath) {
    const queryIdx = (req.originalUrl || '').indexOf('?');
    const queryStr = queryIdx >= 0 ? req.originalUrl.slice(queryIdx) : '';
    return res.redirect(301, `${redirectTarget}${queryStr}`);
  }

  res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  try {
    const host = (req.headers['x-forwarded-host'] || req.headers.host || '').toString().toLowerCase();
    const proto = (req.headers['x-forwarded-proto'] || req.protocol || 'https').toString().toLowerCase();
    const isLocal =
      host.includes('localhost') ||
      host.includes('127.0.0.1') ||
      host.includes('0.0.0.0') ||
      host.includes('run.app');
    const origin = isLocal && host ? `${proto}://${host}` : 'https://www.srifabric.com';
    const { html, statusCode } = await injectRouteSeoHtmlWithStatusAsync(
      getIndexHtmlTemplate(),
      req.path,
      origin
    );
    res.status(statusCode).send(html);
  } catch {
    res.sendFile(distIndexPath);
  }
});

const portNumber = Number(PORT) || 3000;
app.listen(portNumber, '0.0.0.0', () => {
  console.log(`SRI Fabrics full-stack server running on http://0.0.0.0:${portNumber}`);
});
