import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { eq } from 'drizzle-orm';
import { db, isDatabaseConfigured } from '../db/index.ts';
import { media } from '../db/schema.ts';

const DEFAULT_PUBLIC_SITE_URL = 'https://www.srifabric.com';
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB max for email images

// Map any legacy broken paths from old templates/drafts to verified existing files
const LEGACY_BROKEN_IMAGE_MAP: Record<string, string> = {
  '/printing2.png': '/blog2.png',
  '/slides/hero-fabrics-3.jpg': '/slides/hero-sarees-2.jpg',
  '/slides/hero-fabrics-4.jpg': '/slides/hero-desktop-20.jpg',
};

const ALLOWED_MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/gif': 'gif',
  'image/webp': 'webp',
};

const EXT_TO_MIME: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  gif: 'image/gif',
  webp: 'image/webp',
};

interface StoredImage {
  mimeType: string;
  buffer: Buffer;
}

// Fast in-memory cache so repeated email proxy fetches (Gmail/Apple/Outlook) hit RAM immediately
const memoryImageCache = new Map<string, StoredImage>();
const UPLOAD_FALLBACK_DIR = path.resolve(process.cwd(), 'public/uploads/promotional');

export function resolvePublicSiteOrigin(requestHost?: string, _requestProto?: string): string {
  const configured = (process.env.PUBLIC_SITE_URL || process.env.SITE_URL || '').trim().replace(/\/+$/, '');
  if (configured && /^https?:\/\//i.test(configured)) {
    return configured;
  }

  const host = (requestHost || '').trim().toLowerCase();
  const isPrivateOrLocal =
    !host ||
    host.includes('localhost') ||
    host.includes('127.0.0.1') ||
    host.includes('0.0.0.0') ||
    host.includes('.run.app');

  if (!isPrivateOrLocal) {
    return `https://${host}`;
  }

  return DEFAULT_PUBLIC_SITE_URL;
}

function parseImageDataUrl(dataUrl: string): { mimeType: string; buffer: Buffer; ext: string } {
  const match = dataUrl.trim().match(/^data:(image\/(?:png|jpe?g|gif|webp));base64,([A-Za-z0-9+/=\s]+)$/i);
  if (!match) {
    throw new Error('Invalid image format. Please upload a PNG, JPG, GIF, or WebP image.');
  }

  const rawMime = match[1].toLowerCase();
  const mimeType = rawMime === 'image/jpg' ? 'image/jpeg' : rawMime;
  const ext = ALLOWED_MIME_TO_EXT[mimeType];
  if (!ext) {
    throw new Error('Unsupported image format. Allowed formats: PNG, JPG, GIF, WebP.');
  }

  const base64Clean = match[2].replace(/\s+/g, '');
  const buffer = Buffer.from(base64Clean, 'base64');

  if (buffer.length === 0) {
    throw new Error('Uploaded image is empty.');
  }
  if (buffer.length > MAX_UPLOAD_BYTES) {
    throw new Error('Image exceeds the 5 MB limit for promotional emails. Please use a smaller file.');
  }

  return { mimeType, buffer, ext };
}

/**
 * Persists a promotional email image (from base64 data URL) into PostgreSQL media table
 * (with in-memory cache and disk fallback) so email clients can fetch it via public HTTPS URL.
 */
export async function savePromotionalImageFromDataUrl(
  dataUrl: string,
  fileName?: string
): Promise<{ id: string; mimeType: string; size: number }> {
  const { mimeType, buffer, ext } = parseImageDataUrl(dataUrl);
  const safeName =
    (fileName || `promo-${Date.now()}.${ext}`)
      .replace(/[^a-zA-Z0-9._-]/g, '_')
      .slice(0, 120) || `promo-${Date.now()}.${ext}`;

  // 1. Primary durable storage: PostgreSQL media table (survives Render/Cloud Run restarts)
  if (isDatabaseConfigured()) {
    try {
      const normalizedDataUrl = `data:${mimeType};base64,${buffer.toString('base64')}`;
      const [inserted] = await db
        .insert(media)
        .values({
          fileName: safeName,
          url: normalizedDataUrl,
          mimeType,
          fileSize: buffer.length,
          caption: 'promotional-email',
        })
        .returning({ id: media.id });

      if (inserted?.id) {
        const id = String(inserted.id);
        memoryImageCache.set(id, { mimeType, buffer });
        return { id, mimeType, size: buffer.length };
      }
    } catch (dbErr) {
      console.warn('[PromotionalMedia] DB insert failed, falling back to local storage:', dbErr);
    }
  }

  // 2. Fallback: deterministic content-hash ID in memory + disk
  const hashId = `pm_${crypto.createHash('sha1').update(buffer).digest('hex').slice(0, 16)}`;
  memoryImageCache.set(hashId, { mimeType, buffer });

  try {
    fs.mkdirSync(UPLOAD_FALLBACK_DIR, { recursive: true });
    fs.writeFileSync(path.join(UPLOAD_FALLBACK_DIR, `${hashId}.${ext}`), buffer);
  } catch (fsErr) {
    console.warn('[PromotionalMedia] Disk fallback write warning:', fsErr);
  }

  return { id: hashId, mimeType, size: buffer.length };
}

/**
 * Looks up a stored promotional image by ID for public HTTP serving (GET /api/promotional-media/:id).
 */
export async function getPromotionalImageById(rawId: string): Promise<StoredImage | null> {
  const id = (rawId || '').trim();
  // Strict allowlist prevents any path traversal
  if (!/^[a-zA-Z0-9_-]{1,64}$/.test(id)) {
    return null;
  }

  const cached = memoryImageCache.get(id);
  if (cached) {
    return cached;
  }

  // 1. Check PostgreSQL media table for numeric IDs
  if (/^\d+$/.test(id) && isDatabaseConfigured()) {
    try {
      const rows = await db
        .select()
        .from(media)
        .where(eq(media.id, Number(id)))
        .limit(1);

      const row = rows[0];
      if (row?.url && row.url.startsWith('data:image/')) {
        const parsed = parseImageDataUrl(row.url);
        const stored: StoredImage = { mimeType: parsed.mimeType, buffer: parsed.buffer };
        memoryImageCache.set(id, stored);
        return stored;
      }
    } catch (dbErr) {
      console.warn('[PromotionalMedia] DB read error:', dbErr);
    }
  }

  // 2. Check disk fallback directory
  try {
    if (fs.existsSync(UPLOAD_FALLBACK_DIR)) {
      for (const ext of Object.keys(EXT_TO_MIME)) {
        const candidate = path.join(UPLOAD_FALLBACK_DIR, `${id}.${ext}`);
        if (fs.existsSync(candidate)) {
          const buffer = fs.readFileSync(candidate);
          const stored: StoredImage = { mimeType: EXT_TO_MIME[ext], buffer };
          memoryImageCache.set(id, stored);
          return stored;
        }
      }
    }
  } catch {
    // Ignore disk lookup error
  }

  return null;
}

function encodePathSegments(pathname: string): string {
  return pathname
    .split('/')
    .map((seg) => {
      if (!seg) return '';
      try {
        return encodeURIComponent(decodeURIComponent(seg));
      } catch {
        return encodeURIComponent(seg);
      }
    })
    .join('/');
}

function normalizeUrlPath(rawPath: string): string {
  const [pathname, query] = rawPath.split('?');
  const mappedPath = LEGACY_BROKEN_IMAGE_MAP[pathname] || pathname;
  const encodedPath = encodePathSegments(mappedPath);
  return query ? `${encodedPath}?${query}` : encodedPath;
}

/**
 * Prepares promotional email HTML for real inbox delivery (Gmail, Apple Mail, Outlook, Yahoo):
 * 1. Converts any inline base64 data:image/... URIs into hosted public HTTPS URLs (/api/promotional-media/:id)
 *    because Gmail, Outlook, and Yahoo block data: URIs.
 * 2. Converts all relative image URLs (/slides/..., /printing1.png, etc.) to absolute https:// URLs.
 * 3. Rewrites localhost / preview-only *.run.app origins to the public site domain.
 * 4. Heals legacy broken template paths (/printing2.png, /slides/hero-fabrics-3.jpg, /slides/hero-fabrics-4.jpg).
 */
export async function prepareEmailHtmlForDelivery(html: string, publicBaseUrl?: string): Promise<string> {
  if (!html) return html;

  const origin = resolvePublicSiteOrigin(
    publicBaseUrl ? publicBaseUrl.replace(/^https?:\/\//i, '').replace(/\/.*$/, '') : undefined
  );

  // Deduplicate identical data URLs within a single email
  const dataUrlMap = new Map<string, string>();
  const matches: Array<{ full: string; attr: string; quote: string; value: string }> = [];

  const attrRegex = /\b(src|background)\s*=\s*(["'])([^"']+)\2/gi;
  let m: RegExpExecArray | null;
  while ((m = attrRegex.exec(html)) !== null) {
    matches.push({
      full: m[0],
      attr: m[1],
      quote: m[2],
      value: m[3],
    });
  }

  if (matches.length === 0) return html;

  let output = html;
  for (const item of matches) {
    const rawVal = item.value.trim();
    let resolved = rawVal;

    if (/^data:image\/(?:png|jpe?g|gif|webp);base64,/i.test(rawVal)) {
      // Host inline uploaded image so Gmail/Outlook/Apple Mail can fetch it via HTTPS
      let hostedUrl = dataUrlMap.get(rawVal);
      if (!hostedUrl) {
        try {
          const saved = await savePromotionalImageFromDataUrl(rawVal);
          hostedUrl = `${origin}/api/promotional-media/${saved.id}`;
          dataUrlMap.set(rawVal, hostedUrl);
        } catch (err) {
          console.warn('[PromotionalMedia] Could not convert inline data URL:', err);
          continue;
        }
      }
      resolved = hostedUrl;
    } else if (rawVal.startsWith('//')) {
      resolved = `https:${rawVal}`;
    } else if (rawVal.startsWith('/')) {
      resolved = `${origin}${normalizeUrlPath(rawVal)}`;
    } else if (/^https?:\/\//i.test(rawVal)) {
      try {
        const parsed = new URL(rawVal);
        const host = parsed.hostname.toLowerCase();
        const isLocalOrPreview =
          host === 'localhost' ||
          host === '127.0.0.1' ||
          host === '0.0.0.0' ||
          host.endsWith('.run.app');

        const mappedPath = LEGACY_BROKEN_IMAGE_MAP[parsed.pathname] || parsed.pathname;
        if (isLocalOrPreview || mappedPath !== parsed.pathname) {
          const targetOrigin = isLocalOrPreview ? origin : parsed.origin;
          const query = parsed.search || '';
          resolved = `${targetOrigin}${encodePathSegments(mappedPath)}${query}`;
        }
      } catch {
        // Keep original URL if unparseable
      }
    }

    if (resolved !== rawVal) {
      output = output.replace(item.full, `${item.attr}=${item.quote}${resolved}${item.quote}`);
    }
  }

  return output;
}
