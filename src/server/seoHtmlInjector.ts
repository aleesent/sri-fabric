import {
  DEFAULT_ROBOTS,
  LOCATION_REDIRECT_MAP,
  PAGE_SEO_CONFIG,
  PageSeoConfig,
  SITE_NAME,
  SITE_URL,
  createBreadcrumb,
  resolveStaticPageSeo,
} from '../config/seoPages.ts';
import { SEO_LOCATIONS } from '../data/seoLocations.ts';
import {
  FALLBACK_BLOG_POSTS,
  FALLBACK_COLLECTIONS,
  loadFabricsFromExcel,
} from './fallbackData.ts';
import { db, isDatabaseConfigured } from '../db/index.ts';
import { blogPosts, collections, fabrics } from '../db/schema.ts';
import { eq } from 'drizzle-orm';

function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeHtmlText(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function safeJsonLdString(data: Record<string, any> | Array<Record<string, any>>): string {
  return JSON.stringify(data).replace(/</g, '\\u003c').replace(/>/g, '\\u003e');
}

function toAbsoluteUrl(url: string | undefined | null, fallbackPath: string, origin = SITE_URL): string {
  const raw = (url || '').trim();
  if (!raw) return `${origin}${fallbackPath}`;
  if (raw.startsWith('http://') || raw.startsWith('https://')) return raw;
  return `${origin}${raw.startsWith('/') ? raw : `/${raw}`}`;
}

function truncateSeoText(text: string, maxLen: number): string {
  const clean = (text || '').replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  const sliced = clean.slice(0, maxLen - 1);
  const lastSpace = sliced.lastIndexOf(' ');
  return `${(lastSpace > maxLen * 0.6 ? sliced.slice(0, lastSpace) : sliced).replace(/[,.;:\-\s]+$/, '')}…`;
}

// Fast 5-minute in-memory snapshot for server-side multi-page SEO lookups (Excel + PostgreSQL)
interface DynamicSeoSnapshot {
  fetchedAt: number;
  fabricsBySlug: Map<string, any>;
  allFabrics: any[];
  blogsBySlug: Map<string, any>;
  collectionsBySlug: Map<string, any>;
}

let cachedSnapshot: DynamicSeoSnapshot | null = null;
const SNAPSHOT_TTL_MS = 5 * 60 * 1000;

function buildFallbackSnapshot(): DynamicSeoSnapshot {
  const fabricsBySlug = new Map<string, any>();
  const allFabrics: any[] = [];
  try {
    const excelFabs = loadFabricsFromExcel();
    for (const f of excelFabs) {
      if (f.slug) {
        fabricsBySlug.set(f.slug, f);
        allFabrics.push(f);
      }
    }
  } catch {
    // ignore excel parse errors
  }

  const blogsBySlug = new Map<string, any>();
  for (const p of FALLBACK_BLOG_POSTS) {
    if (p.slug) blogsBySlug.set(p.slug, p);
  }

  const collectionsBySlug = new Map<string, any>();
  for (const c of FALLBACK_COLLECTIONS) {
    if (c.slug) collectionsBySlug.set(c.slug, c);
  }

  return {
    fetchedAt: Date.now(),
    fabricsBySlug,
    allFabrics,
    blogsBySlug,
    collectionsBySlug,
  };
}

async function getDynamicSeoSnapshot(): Promise<DynamicSeoSnapshot> {
  if (cachedSnapshot && Date.now() - cachedSnapshot.fetchedAt < SNAPSHOT_TTL_MS) {
    return cachedSnapshot;
  }

  const snap = buildFallbackSnapshot();

  if (isDatabaseConfigured()) {
    try {
      const [dbFabs, dbBlogs, dbCols] = await Promise.all([
        db.select().from(fabrics).where(eq(fabrics.isActive, true)).catch(() => []),
        db.select().from(blogPosts).where(eq(blogPosts.status, 'PUBLISHED')).catch(() => []),
        db.select().from(collections).where(eq(collections.isActive, true)).catch(() => []),
      ]);

      for (const f of dbFabs) {
        if (f.slug) {
          const existing = snap.fabricsBySlug.get(f.slug);
          const merged = existing ? { ...existing, ...f } : f;
          snap.fabricsBySlug.set(f.slug, merged);
        }
      }
      snap.allFabrics = Array.from(snap.fabricsBySlug.values());

      for (const b of dbBlogs) {
        if (b.slug) {
          snap.blogsBySlug.set(b.slug, b);
        }
      }

      for (const c of dbCols) {
        if (c.slug) {
          snap.collectionsBySlug.set(c.slug, c);
        }
      }
    } catch {
      // Fallback snapshot already populated
    }
  }

  cachedSnapshot = snap;
  return snap;
}

function classifyCategoryMeta(fabric: any): { name: string; path: string } {
  const ft = (fabric.fabricType || '').toLowerCase();
  const kw = (fabric.keywords || '').toLowerCase();
  const nm = (fabric.name || '').toLowerCase();

  if (ft.includes('saree') || kw.includes('sri-sar')) {
    return { name: 'Sarees', path: '/sarees' };
  }
  if (ft.includes('top') || ft.includes('dupatta') || nm.includes('kurta set') || kw.includes('sri-td')) {
    return { name: 'Top + Dupatta', path: '/top-dupatta' };
  }
  return { name: 'Fabrics', path: '/fabrics' };
}

function buildProductSeo(matched: any, cleanPath: string): PageSeoConfig {
  const cat = classifyCategoryMeta(matched);
  const title = truncateSeoText(`${matched.name} | Wholesale Surat – ${SITE_NAME}`, 65);
  const rawDesc =
    matched.description && matched.description.length > 40
      ? matched.description
      : `Wholesale ${matched.name} (${cat.name}) direct from SRI FABRIC Surat. Ready-stock bulk supply, sample swatches, and made-to-order B2B production.`;
  const description = truncateSeoText(rawDesc, 158);
  const primaryImg = matched.primaryImageUrl || '/slides/hero-fabrics-home.jpg';
  const absoluteImg = toAbsoluteUrl(primaryImg, '/slides/hero-fabrics-home.jpg');

  const galleryImages = Array.isArray(matched.images)
    ? matched.images
        .map((img: any) => (typeof img === 'string' ? img : img?.imageUrl))
        .filter(Boolean)
        .map((url: string) => toAbsoluteUrl(url, '/slides/hero-fabrics-home.jpg'))
    : [];
  const uniqueImages = Array.from(new Set([absoluteImg, ...galleryImages])).slice(0, 6);

  return {
    path: cleanPath,
    title,
    description,
    keywords: `${matched.name}, ${matched.name} wholesale, ${cat.name} wholesale Surat, ${matched.fabricType || 'textile'} Surat, wholesale fabric Surat, SRI FABRIC Surat`,
    canonicalPath: `/fabrics/${matched.slug}`,
    ogImage: primaryImg,
    ogImageAlt: `${matched.name} — SRI FABRIC Surat`,
    ogType: 'product',
    robots: DEFAULT_ROBOTS,
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'Product',
        name: matched.name,
        description,
        image: uniqueImages,
        sku: matched.designId || matched.slug,
        category: cat.name,
        ...(matched.composition ? { material: matched.composition } : {}),
        brand: {
          '@type': 'Brand',
          name: SITE_NAME,
        },
        url: `${SITE_URL}/fabrics/${matched.slug}`,
        offers: {
          '@type': 'Offer',
          availability: 'https://schema.org/InStock',
          priceCurrency: 'INR',
          url: `${SITE_URL}/fabrics/${matched.slug}`,
          businessFunction: 'http://purl.org/goodrelations/v1#Sell',
          eligibleCustomerType: 'http://purl.org/goodrelations/v1#Business',
          seller: { '@id': `${SITE_URL}/#organization` },
        },
      },
      createBreadcrumb([
        { name: 'Home', path: '/' },
        { name: cat.name, path: cat.path },
        { name: matched.name, path: `/fabrics/${matched.slug}` },
      ]),
    ],
  };
}

function buildBlogSeo(post: any, cleanPath: string): PageSeoConfig {
  const title = truncateSeoText(`${post.title} | ${SITE_NAME}`, 65);
  const description = truncateSeoText(post.excerpt || post.title, 158);
  const ogImage = post.featuredImageUrl || '/blog2.webp';
  const absoluteImg = toAbsoluteUrl(ogImage, '/blog2.webp');
  const published = post.publishDate || '2026-01-15T09:00:00+05:30';

  return {
    path: cleanPath,
    title,
    description,
    keywords: `${post.tags || ''}, ${post.title}, SRI FABRIC blog, textile sourcing Surat, fabric wholesale India`.replace(/^,\s*/, ''),
    canonicalPath: `/blog/${post.slug}`,
    ogImage,
    ogImageAlt: post.title,
    ogType: 'article',
    robots: DEFAULT_ROBOTS,
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'BlogPosting',
        headline: post.title,
        description,
        image: [absoluteImg],
        datePublished: published,
        dateModified: published,
        inLanguage: 'en-IN',
        author: {
          '@type': 'Organization',
          name: post.author || 'SRI FABRIC Textile Advisory Team',
          url: SITE_URL,
        },
        publisher: {
          '@type': 'Organization',
          '@id': `${SITE_URL}/#organization`,
          name: SITE_NAME,
          logo: {
            '@type': 'ImageObject',
            url: `${SITE_URL}/logo.png`,
          },
        },
        mainEntityOfPage: {
          '@type': 'WebPage',
          '@id': `${SITE_URL}/blog/${post.slug}`,
        },
      },
      createBreadcrumb([
        { name: 'Home', path: '/' },
        { name: 'Blog', path: '/blog' },
        { name: post.title, path: `/blog/${post.slug}` },
      ]),
    ],
  };
}

function buildLocationSeo(locationSlug: string, cleanPath: string): PageSeoConfig | null {
  const loc = SEO_LOCATIONS[locationSlug];
  if (!loc) return null;

  const canonicalPath = `/locations/${locationSlug}`;
  const canonicalUrl = `${SITE_URL}${canonicalPath}`;

  return {
    path: cleanPath,
    title: truncateSeoText(loc.metaTitle, 65),
    description: truncateSeoText(loc.metaDescription, 158),
    keywords: `wholesale fabrics ${loc.name}, wholesale sarees ${loc.name}, B2B textile supplier ${loc.name}, fabric wholesale Surat to ${loc.name}, ${loc.keyProducts.slice(0, 3).join(', ')}`,
    canonicalPath,
    ogImage: '/slides/hero-fabrics-home.jpg',
    ogImageAlt: `SRI FABRIC Wholesale Textile Supply — ${loc.name}`,
    ogType: 'website',
    robots: DEFAULT_ROBOTS,
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'WholesaleStore',
        name: `SRI FABRIC – ${loc.name} B2B Wholesale Hub`,
        alternateName: 'Sri Fabric Textile Wholesale Surat',
        description: loc.metaDescription,
        url: canonicalUrl,
        telephone: '+91-98751-98837',
        email: 'info@srifabrics.com',
        priceRange: '₹₹',
        image: `${SITE_URL}/slides/hero-fabrics-home.jpg`,
        address: {
          '@type': 'PostalAddress',
          streetAddress: 'Ring Road Textile Market',
          addressLocality: 'Surat',
          addressRegion: 'Gujarat',
          postalCode: '395002',
          addressCountry: 'IN',
        },
        geo: {
          '@type': 'GeoCoordinates',
          latitude: 21.1959,
          longitude: 72.8302,
        },
        areaServed: [
          { '@type': 'City', name: loc.name },
          { '@type': 'State', name: loc.state },
          { '@type': 'Country', name: loc.country },
        ],
        openingHoursSpecification: [
          {
            '@type': 'OpeningHoursSpecification',
            dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
            opens: '09:30',
            closes: '19:30',
          },
        ],
      },
      createBreadcrumb([
        { name: 'Home', path: '/' },
        { name: 'Wholesale Sourcing Hubs', path: '/locations/india' },
        { name: loc.name, path: canonicalPath },
      ]),
      ...(loc.faqs && loc.faqs.length > 0
        ? [
            {
              '@context': 'https://schema.org',
              '@type': 'FAQPage',
              mainEntity: loc.faqs.map((faq) => ({
                '@type': 'Question',
                name: faq.question,
                acceptedAnswer: {
                  '@type': 'Answer',
                  text: faq.answer,
                },
              })),
            },
          ]
        : []),
    ],
  };
}

function buildCollectionSeo(colSlug: string, snap: DynamicSeoSnapshot, cleanPath: string): PageSeoConfig | null {
  const staticPath = `/collections/${colSlug}`;
  if (PAGE_SEO_CONFIG[staticPath]) {
    return PAGE_SEO_CONFIG[staticPath];
  }

  const col = snap.collectionsBySlug.get(colSlug);
  if (!col) return null;

  const title = truncateSeoText(`${col.name} Wholesale Collection Surat – ${SITE_NAME}`, 65);
  const description = truncateSeoText(
    col.description ||
      `Explore ${col.name} wholesale fabrics and sarees directly from SRI FABRIC Surat for boutiques, fashion labels, and bulk B2B orders.`,
    158
  );

  return {
    path: cleanPath,
    title,
    description,
    keywords: `${col.name}, ${col.name} wholesale Surat, ${col.name} fabric supplier India, SRI FABRIC Surat`,
    canonicalPath: staticPath,
    ogImage: col.imageUrl || '/slides/hero-fabrics-home.jpg',
    ogImageAlt: `${col.name} Wholesale Collection — SRI FABRIC Surat`,
    ogType: 'website',
    robots: DEFAULT_ROBOTS,
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        '@id': `${SITE_URL}${staticPath}#webpage`,
        name: `${col.name} | SRI FABRIC Surat`,
        description,
        url: `${SITE_URL}${staticPath}`,
        inLanguage: 'en-IN',
        isPartOf: { '@id': `${SITE_URL}/#website` },
      },
      createBreadcrumb([
        { name: 'Home', path: '/' },
        { name: 'Collections', path: '/collections' },
        { name: col.name, path: staticPath },
      ]),
    ],
  };
}

function enrichCategoryWithItemList(seo: PageSeoConfig, cleanPath: string, allFabrics: any[]): PageSeoConfig {
  if (cleanPath !== '/sarees' && cleanPath !== '/fabrics' && cleanPath !== '/top-dupatta') {
    return seo;
  }

  const matched = allFabrics
    .filter((f) => {
      const cat = classifyCategoryMeta(f);
      return cat.path === cleanPath;
    })
    .slice(0, 12);

  if (matched.length === 0) return seo;

  const itemListSchema = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: seo.title,
    numberOfItems: matched.length,
    itemListElement: matched.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      url: `${SITE_URL}/fabrics/${item.slug}`,
      image: toAbsoluteUrl(item.primaryImageUrl, '/slides/hero-fabrics-home.jpg'),
    })),
  };

  const baseJsonLd = Array.isArray(seo.jsonLd) ? seo.jsonLd : seo.jsonLd ? [seo.jsonLd] : [];
  return {
    ...seo,
    jsonLd: [...baseJsonLd, itemListSchema],
  };
}

function resolveWithSnapshot(rawPathname: string, snap: DynamicSeoSnapshot): PageSeoConfig {
  const cleanPath = (rawPathname || '/').split('?')[0].split('#')[0].replace(/\/+$/, '') || '/';

  // 1. Dynamic Product Detail Route (/fabrics/:slug)
  if (cleanPath.startsWith('/fabrics/')) {
    const slug = cleanPath.replace('/fabrics/', '');
    const matched = snap.fabricsBySlug.get(slug);
    if (matched) return buildProductSeo(matched, cleanPath);
  }

  // 2. Dynamic Blog Detail Route (/blog/:slug)
  if (cleanPath.startsWith('/blog/')) {
    const slug = cleanPath.replace('/blog/', '');
    const post = snap.blogsBySlug.get(slug);
    if (post) return buildBlogSeo(post, cleanPath);
  }

  // 3. Collection Detail Route (/collections/:slug)
  if (cleanPath.startsWith('/collections/')) {
    const slug = cleanPath.replace('/collections/', '');
    const colSeo = buildCollectionSeo(slug, snap, cleanPath);
    if (colSeo) return colSeo;
  }

  // 4. Location Hub Routes (/locations/:slug or shorthand aliases)
  const redirectedLocation = LOCATION_REDIRECT_MAP[cleanPath];
  const locationSlug = redirectedLocation
    ? redirectedLocation.replace('/locations/', '')
    : cleanPath.startsWith('/locations/')
    ? cleanPath.replace('/locations/', '')
    : null;

  if (locationSlug) {
    const locSeo = buildLocationSeo(locationSlug, cleanPath);
    if (locSeo) return locSeo;
  }

  // 5. Static Core Multi-Page Routes enriched with category ItemLists
  const staticSeo = resolveStaticPageSeo(cleanPath);
  return enrichCategoryWithItemList(staticSeo, staticSeo.canonicalPath, snap.allFabrics);
}

export function resolveDynamicServerSeo(rawPathname: string): PageSeoConfig {
  const snap = cachedSnapshot || buildFallbackSnapshot();
  return resolveWithSnapshot(rawPathname, snap);
}

export async function resolveDynamicServerSeoAsync(rawPathname: string): Promise<PageSeoConfig> {
  const snap = await getDynamicSeoSnapshot();
  return resolveWithSnapshot(rawPathname, snap);
}

function applySeoToHtml(htmlTemplate: string, seo: PageSeoConfig, originOverride?: string): string {
  const canonicalOrigin = (originOverride || SITE_URL).replace(/\/+$/, '');
  const canonicalUrl = `${canonicalOrigin}${
    seo.canonicalPath.startsWith('/') ? seo.canonicalPath : `/${seo.canonicalPath}`
  }`;
  const ogImageUrl = toAbsoluteUrl(seo.ogImage, '/slides/hero-fabrics-home.jpg', canonicalOrigin);

  let html = htmlTemplate;

  const replaceTag = (pattern: RegExp, replacement: string) => {
    if (pattern.test(html)) {
      html = html.replace(pattern, replacement);
    } else {
      html = html.replace('</head>', `    ${replacement}\n  </head>`);
    }
  };

  replaceTag(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtmlText(seo.title)}</title>`);

  replaceTag(
    /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="description" content="${escapeHtmlAttr(seo.description)}" />`
  );

  replaceTag(
    /<meta\s+name="keywords"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="keywords" content="${escapeHtmlAttr(seo.keywords)}" />`
  );

  replaceTag(
    /<meta\s+name="robots"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="robots" content="${escapeHtmlAttr(seo.robots || DEFAULT_ROBOTS)}" />`
  );

  replaceTag(
    /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i,
    `<link rel="canonical" href="${escapeHtmlAttr(canonicalUrl)}" />`
  );

  replaceTag(
    /<link\s+rel="alternate"\s+hreflang="en-IN"\s+href="[^"]*"\s*\/?>/i,
    `<link rel="alternate" hreflang="en-IN" href="${escapeHtmlAttr(canonicalUrl)}" />`
  );

  replaceTag(
    /<link\s+rel="alternate"\s+hreflang="x-default"\s+href="[^"]*"\s*\/?>/i,
    `<link rel="alternate" hreflang="x-default" href="${escapeHtmlAttr(canonicalUrl)}" />`
  );

  // OpenGraph tags
  replaceTag(
    /<meta\s+property="og:type"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:type" content="${escapeHtmlAttr(seo.ogType)}" />`
  );
  replaceTag(
    /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:title" content="${escapeHtmlAttr(seo.title)}" />`
  );
  replaceTag(
    /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:description" content="${escapeHtmlAttr(seo.description)}" />`
  );
  replaceTag(
    /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:url" content="${escapeHtmlAttr(canonicalUrl)}" />`
  );
  replaceTag(
    /<meta\s+property="og:image"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:image" content="${escapeHtmlAttr(ogImageUrl)}" />`
  );
  replaceTag(
    /<meta\s+property="og:image:alt"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:image:alt" content="${escapeHtmlAttr(seo.ogImageAlt)}" />`
  );

  // Twitter / X card tags
  replaceTag(
    /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:title" content="${escapeHtmlAttr(seo.title)}" />`
  );
  replaceTag(
    /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:description" content="${escapeHtmlAttr(seo.description)}" />`
  );
  replaceTag(
    /<meta\s+name="twitter:image"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:image" content="${escapeHtmlAttr(ogImageUrl)}" />`
  );
  replaceTag(
    /<meta\s+name="twitter:image:alt"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:image:alt" content="${escapeHtmlAttr(seo.ogImageAlt)}" />`
  );

  // Route-specific Schema.org JSON-LD
  const hasJsonLd = Array.isArray(seo.jsonLd) ? seo.jsonLd.length > 0 : Boolean(seo.jsonLd);
  const jsonLdScript = hasJsonLd
    ? `<script id="route-page-jsonld" type="application/ld+json">${safeJsonLdString(seo.jsonLd)}</script>`
    : '';

  if (/<script[^>]*id="route-page-jsonld"[^>]*>[\s\S]*?<\/script>/i.test(html)) {
    html = html.replace(/<script[^>]*id="route-page-jsonld"[^>]*>[\s\S]*?<\/script>/i, jsonLdScript);
  } else if (hasJsonLd) {
    html = html.replace('</head>', `    ${jsonLdScript}\n  </head>`);
  }

  return html;
}

/**
 * Synchronous server-side route SEO injection (used by Vite dev transformIndexHtml).
 */
export function injectRouteSeoHtml(
  htmlTemplate: string,
  rawPathname: string,
  originOverride?: string
): string {
  const seo = resolveDynamicServerSeo(rawPathname);
  return applySeoToHtml(htmlTemplate, seo, originOverride);
}

/**
 * Async server-side route SEO injection with full PostgreSQL + Excel catalog/blog/collection resolution.
 */
export async function injectRouteSeoHtmlAsync(
  htmlTemplate: string,
  rawPathname: string,
  originOverride?: string
): Promise<string> {
  const seo = await resolveDynamicServerSeoAsync(rawPathname);
  return applySeoToHtml(htmlTemplate, seo, originOverride);
}
