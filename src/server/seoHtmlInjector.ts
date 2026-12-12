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

interface ResolvedRouteSeo {
  seo: PageSeoConfig;
  statusCode: number;
  ssrMainHtml: string;
}

function buildNotFoundSeo(cleanPath: string): PageSeoConfig {
  return {
    path: cleanPath,
    title: `Page Not Found | ${SITE_NAME} Surat`,
    description:
      'The page you requested could not be found on SRI FABRIC. Explore our wholesale sarees, printed fabrics, and top + dupatta collections from Surat.',
    keywords: 'SRI FABRIC, wholesale fabrics Surat, wholesale sarees Surat',
    canonicalPath: cleanPath,
    ogImage: '/slides/hero-collection-desktop.jpg',
    ogImageAlt: 'SRI FABRIC Surat — Wholesale Sarees & Fabrics',
    ogType: 'website',
    robots: 'noindex, follow',
    jsonLd: [],
  };
}

function renderSiteLinksNav(): string {
  const links = [
    { href: '/', label: 'Home' },
    { href: '/sarees', label: 'Wholesale Sarees' },
    { href: '/fabrics', label: 'Wholesale Fabrics' },
    { href: '/top-dupatta', label: 'Top + Dupatta Sets' },
    { href: '/collections', label: 'Collections' },
    { href: '/manufacturing', label: 'Manufacturing' },
    { href: '/about', label: 'About Us' },
    { href: '/blog', label: 'Textile Blog' },
    { href: '/contact', label: 'Contact & Swatches' },
  ];
  return `<nav aria-label="Primary Navigation">${links
    .map((l) => `<a href="${l.href}">${escapeHtmlText(l.label)}</a>`)
    .join(' | ')}</nav>`;
}

function renderLocationHubLinks(): string {
  const items = Object.values(SEO_LOCATIONS)
    .map(
      (loc) =>
        `<li><a href="/locations/${escapeHtmlAttr(loc.slug)}">Wholesale Fabrics &amp; Sarees ${escapeHtmlText(loc.name)}</a></li>`
    )
    .join('');
  return `<section><h2>B2B Wholesale Textile Supply Across India</h2><ul>${items}</ul></section>`;
}

function renderProductLinksSection(heading: string, items: any[]): string {
  if (!items.length) return '';
  const list = items
    .slice(0, 18)
    .map(
      (p) =>
        `<li><a href="/fabrics/${escapeHtmlAttr(p.slug)}">${escapeHtmlText(p.name)}</a></li>`
    )
    .join('');
  return `<section><h2>${escapeHtmlText(heading)}</h2><ul>${list}</ul></section>`;
}

function buildSsrBodySnapshot(
  seo: PageSeoConfig,
  cleanPath: string,
  snap: DynamicSeoSnapshot,
  extraMainHtml = ''
): string {
  const h1Text = seo.title.split('|')[0].split('–')[0].trim() || seo.title;
  return `<div class="max-w-5xl mx-auto px-6 py-12 text-[#1c1917] bg-[#faf7f2]"><header>${renderSiteLinksNav()}</header><main><h1>${escapeHtmlText(h1Text)}</h1><p>${escapeHtmlText(seo.description)}</p>${extraMainHtml}</main><footer><p>SRI FABRIC — Ring Road Textile Market, Surat - 395002, Gujarat, India | +91 98751 98837 | info@srifabrics.com</p></footer></div>`;
}

function resolveWithSnapshotDetailed(rawPathname: string, snap: DynamicSeoSnapshot): ResolvedRouteSeo {
  const cleanPath = (rawPathname || '/').split('?')[0].split('#')[0].replace(/\/+$/, '') || '/';

  // 0. Admin routes (always noindex)
  if (cleanPath.startsWith('/admin') || cleanPath.startsWith('/arvexa')) {
    const seo = resolveStaticPageSeo(cleanPath);
    return {
      seo,
      statusCode: 200,
      ssrMainHtml: buildSsrBodySnapshot(seo, cleanPath, snap),
    };
  }

  // 1. Dynamic Product Detail Route (/fabrics/:slug)
  if (cleanPath.startsWith('/fabrics/')) {
    const slug = cleanPath.replace('/fabrics/', '');
    const matched = snap.fabricsBySlug.get(slug);
    if (matched) {
      const seo = buildProductSeo(matched, cleanPath);
      const cat = classifyCategoryMeta(matched);
      const specs = [
        matched.fabricType ? `Category: ${matched.fabricType}` : '',
        matched.composition ? `Composition: ${matched.composition}` : '',
        matched.moq ? `MOQ: ${matched.moq}` : '',
      ]
        .filter(Boolean)
        .map((s) => `<li>${escapeHtmlText(s)}</li>`)
        .join('');
      const extra = `<nav aria-label="Breadcrumb"><a href="/">Home</a> &gt; <a href="${cat.path}">${escapeHtmlText(cat.name)}</a> &gt; <span>${escapeHtmlText(matched.name)}</span></nav>${specs ? `<ul>${specs}</ul>` : ''}<p><a href="/contact">Request Wholesale Quote &amp; Swatches</a></p>`;
      return {
        seo,
        statusCode: 200,
        ssrMainHtml: buildSsrBodySnapshot(seo, cleanPath, snap, extra),
      };
    }
    const notFoundSeo = buildNotFoundSeo(cleanPath);
    return {
      seo: notFoundSeo,
      statusCode: 404,
      ssrMainHtml: buildSsrBodySnapshot(
        notFoundSeo,
        cleanPath,
        snap,
        renderProductLinksSection('Browse Wholesale Sarees & Fabrics', snap.allFabrics)
      ),
    };
  }

  // 2. Dynamic Blog Detail Route (/blog/:slug)
  if (cleanPath.startsWith('/blog/')) {
    const slug = cleanPath.replace('/blog/', '');
    const post = snap.blogsBySlug.get(slug);
    if (post) {
      const seo = buildBlogSeo(post, cleanPath);
      const extra = `<nav aria-label="Breadcrumb"><a href="/">Home</a> &gt; <a href="/blog">Blog</a> &gt; <span>${escapeHtmlText(post.title)}</span></nav><article><p>${escapeHtmlText(post.excerpt || '')}</p><p><a href="/blog">View All Textile Sourcing Guides</a></p></article>`;
      return {
        seo,
        statusCode: 200,
        ssrMainHtml: buildSsrBodySnapshot(seo, cleanPath, snap, extra),
      };
    }
    const notFoundSeo = buildNotFoundSeo(cleanPath);
    return {
      seo: notFoundSeo,
      statusCode: 404,
      ssrMainHtml: buildSsrBodySnapshot(notFoundSeo, cleanPath, snap),
    };
  }

  // 3. Collection Detail Route (/collections/:slug)
  if (cleanPath.startsWith('/collections/')) {
    const slug = cleanPath.replace('/collections/', '');
    const colSeo = buildCollectionSeo(slug, snap, cleanPath);
    if (colSeo) {
      const colLinks = Array.from(snap.collectionsBySlug.values())
        .map(
          (c) =>
            `<li><a href="/collections/${escapeHtmlAttr(c.slug)}">${escapeHtmlText(c.name)}</a></li>`
        )
        .join('');
      const extra = `<section><h2>Explore Curated Collections</h2><ul>${colLinks}</ul></section>${renderProductLinksSection('Featured Wholesale Products', snap.allFabrics.slice(0, 12))}`;
      return {
        seo: colSeo,
        statusCode: 200,
        ssrMainHtml: buildSsrBodySnapshot(colSeo, cleanPath, snap, extra),
      };
    }
    const notFoundSeo = buildNotFoundSeo(cleanPath);
    return {
      seo: notFoundSeo,
      statusCode: 404,
      ssrMainHtml: buildSsrBodySnapshot(notFoundSeo, cleanPath, snap),
    };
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
    const loc = SEO_LOCATIONS[locationSlug];
    if (locSeo && loc) {
      const extra = `<p>${escapeHtmlText(loc.subheading)}</p><p>${escapeHtmlText(loc.marketContext || '')}</p>${renderLocationHubLinks()}`;
      return {
        seo: locSeo,
        statusCode: 200,
        ssrMainHtml: buildSsrBodySnapshot(locSeo, cleanPath, snap, extra),
      };
    }
    const notFoundSeo = buildNotFoundSeo(cleanPath);
    return {
      seo: notFoundSeo,
      statusCode: 404,
      ssrMainHtml: buildSsrBodySnapshot(notFoundSeo, cleanPath, snap, renderLocationHubLinks()),
    };
  }

  // 5. Known Static Core Multi-Page Routes
  const normalizedStatic = PAGE_SEO_CONFIG[cleanPath]
    ? cleanPath
    : resolveStaticPageSeo(cleanPath).canonicalPath;
  const isKnownStaticRoute =
    cleanPath === '/' ||
    Boolean(PAGE_SEO_CONFIG[cleanPath]) ||
    Boolean(LOCATION_REDIRECT_MAP[cleanPath]) ||
    cleanPath !== '/' && normalizedStatic !== '/';

  if (!isKnownStaticRoute) {
    const notFoundSeo = buildNotFoundSeo(cleanPath);
    return {
      seo: notFoundSeo,
      statusCode: 404,
      ssrMainHtml: buildSsrBodySnapshot(notFoundSeo, cleanPath, snap, renderLocationHubLinks()),
    };
  }

  const staticSeo = resolveStaticPageSeo(cleanPath);
  const enriched = enrichCategoryWithItemList(staticSeo, staticSeo.canonicalPath, snap.allFabrics);

  let extraHtml = '';
  if (enriched.canonicalPath === '/sarees' || enriched.canonicalPath === '/fabrics' || enriched.canonicalPath === '/top-dupatta') {
    const catProducts = snap.allFabrics.filter(
      (f) => classifyCategoryMeta(f).path === enriched.canonicalPath
    );
    extraHtml = renderProductLinksSection(`Wholesale ${enriched.title.split('|')[0].trim()}`, catProducts);
  } else if (enriched.canonicalPath === '/collections') {
    const colLinks = Array.from(snap.collectionsBySlug.values())
      .map(
        (c) =>
          `<li><a href="/collections/${escapeHtmlAttr(c.slug)}">${escapeHtmlText(c.name)}</a></li>`
      )
      .join('');
    extraHtml = `<section><h2>Wholesale Textile Collections</h2><ul>${colLinks}</ul></section>`;
  } else if (enriched.canonicalPath === '/blog') {
    const blogLinks = Array.from(snap.blogsBySlug.values())
      .map(
        (b) =>
          `<li><a href="/blog/${escapeHtmlAttr(b.slug)}">${escapeHtmlText(b.title)}</a> — ${escapeHtmlText(truncateSeoText(b.excerpt || '', 120))}</li>`
      )
      .join('');
    extraHtml = `<section><h2>Textile Sourcing Guides &amp; Articles</h2><ul>${blogLinks}</ul></section>`;
  } else if (enriched.canonicalPath === '/') {
    extraHtml = `${renderProductLinksSection('Featured Wholesale Sarees & Fabrics', snap.allFabrics.slice(0, 12))}${renderLocationHubLinks()}`;
  } else {
    extraHtml = renderLocationHubLinks();
  }

  return {
    seo: enriched,
    statusCode: 200,
    ssrMainHtml: buildSsrBodySnapshot(enriched, cleanPath, snap, extraHtml),
  };
}

function resolveWithSnapshot(rawPathname: string, snap: DynamicSeoSnapshot): PageSeoConfig {
  return resolveWithSnapshotDetailed(rawPathname, snap).seo;
}

export function resolveDynamicServerSeo(rawPathname: string): PageSeoConfig {
  const snap = cachedSnapshot || buildFallbackSnapshot();
  return resolveWithSnapshot(rawPathname, snap);
}

export async function resolveDynamicServerSeoAsync(rawPathname: string): Promise<PageSeoConfig> {
  const snap = await getDynamicSeoSnapshot();
  return resolveWithSnapshot(rawPathname, snap);
}

function applySeoToHtml(
  htmlTemplate: string,
  seo: PageSeoConfig,
  originOverride?: string,
  ssrMainHtml?: string
): string {
  const canonicalOrigin = (originOverride || SITE_URL).replace(/\/+$/, '');
  const canonicalUrl = `${canonicalOrigin}${
    seo.canonicalPath.startsWith('/') ? seo.canonicalPath : `/${seo.canonicalPath}`
  }`;
  const ogImageUrl = toAbsoluteUrl(seo.ogImage, '/slides/hero-collection-desktop.jpg', canonicalOrigin);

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

  // Remove homepage-only hero image preloads on secondary pages to preserve Core Web Vitals
  if (seo.canonicalPath !== '/') {
    html = html.replace(
      /\s*<link\s+rel="preload"\s+as="image"[\s\S]*?href="\/slides\/hero-[^"]*"[\s\S]*?\/>/gi,
      ''
    );
  }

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

  // Inject crawler-readable semantic SSR body inside #root (idempotent & cleanly replaced by React on mount)
  if (ssrMainHtml) {
    const markedSsr = `<!--ssr-start-->${ssrMainHtml}<!--ssr-end-->`;
    if (/<!--ssr-start-->[\s\S]*?<!--ssr-end-->/.test(html)) {
      html = html.replace(/<!--ssr-start-->[\s\S]*?<!--ssr-end-->/, markedSsr);
    } else if (/<div\s+id="root"\s*><\/div>/i.test(html)) {
      html = html.replace(/<div\s+id="root"\s*><\/div>/i, `<div id="root">${markedSsr}</div>`);
    }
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
  const snap = cachedSnapshot || buildFallbackSnapshot();
  const resolved = resolveWithSnapshotDetailed(rawPathname, snap);
  return applySeoToHtml(htmlTemplate, resolved.seo, originOverride, resolved.ssrMainHtml);
}

/**
 * Async server-side route SEO injection with full PostgreSQL + Excel catalog/blog/collection resolution.
 */
export async function injectRouteSeoHtmlAsync(
  htmlTemplate: string,
  rawPathname: string,
  originOverride?: string
): Promise<string> {
  const { html } = await injectRouteSeoHtmlWithStatusAsync(htmlTemplate, rawPathname, originOverride);
  return html;
}

/**
 * Async server-side route SEO injection returning both rendered HTML and HTTP status (200 or 404).
 */
export async function injectRouteSeoHtmlWithStatusAsync(
  htmlTemplate: string,
  rawPathname: string,
  originOverride?: string
): Promise<{ html: string; statusCode: number; seo: PageSeoConfig }> {
  const snap = await getDynamicSeoSnapshot();
  const resolved = resolveWithSnapshotDetailed(rawPathname, snap);
  return {
    html: applySeoToHtml(htmlTemplate, resolved.seo, originOverride, resolved.ssrMainHtml),
    statusCode: resolved.statusCode,
    seo: resolved.seo,
  };
}

/**
 * Returns every public indexable multi-page route path for build-time static pre-rendering.
 */
export async function getAllIndexableRoutesAsync(): Promise<string[]> {
  const snap = await getDynamicSeoSnapshot();
  const routes = new Set<string>([
    '/',
    '/sarees',
    '/fabrics',
    '/top-dupatta',
    '/collections',
    '/collections/pure-silk',
    '/collections/royal-chinon',
    '/collections/organza',
    '/collections/georgette-luxe',
    '/manufacturing',
    '/about',
    '/contact',
    '/blog',
  ]);

  for (const slug of Object.keys(SEO_LOCATIONS)) {
    routes.add(`/locations/${slug}`);
  }
  for (const colSlug of snap.collectionsBySlug.keys()) {
    routes.add(`/collections/${colSlug}`);
  }
  for (const blogSlug of snap.blogsBySlug.keys()) {
    routes.add(`/blog/${blogSlug}`);
  }
  for (const fabricSlug of snap.fabricsBySlug.keys()) {
    routes.add(`/fabrics/${fabricSlug}`);
  }

  return Array.from(routes);
}
