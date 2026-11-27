import {
  DEFAULT_ROBOTS,
  PageSeoConfig,
  SITE_NAME,
  SITE_URL,
  resolveStaticPageSeo,
} from '../config/seoPages.ts';
import { SEO_LOCATIONS } from '../data/seoLocations.ts';
import { FALLBACK_BLOG_POSTS, loadFabricsFromExcel } from './fallbackData.ts';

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

const LOCATION_ALIAS_MAP: Record<string, string> = {
  '/fabric-wholesale-surat': 'surat',
  '/textile-wholesale-gujarat': 'gujarat',
  '/b2b-fabric-ahmedabad': 'ahmedabad',
  '/wholesale-fabric-mumbai': 'mumbai',
  '/b2b-textile-delhi': 'delhi',
  '/wholesale-fabric-jaipur': 'jaipur',
  '/fabric-wholesale-bengaluru': 'bengaluru',
  '/b2b-textile-india': 'india',
  '/locations': 'india',
};

export function resolveDynamicServerSeo(rawPathname: string): PageSeoConfig {
  const cleanPath = (rawPathname || '/').split('?')[0].split('#')[0].replace(/\/+$/, '') || '/';

  // 1. Dynamic Product Detail Route (/fabrics/:slug)
  if (cleanPath.startsWith('/fabrics/')) {
    const slug = cleanPath.replace('/fabrics/', '');
    try {
      const allFabrics = loadFabricsFromExcel();
      const matched = allFabrics.find((f) => f.slug === slug);
      if (matched) {
        const title = `${matched.name} | Wholesale B2B Supplier – ${SITE_NAME}`;
        const description =
          (matched.description && matched.description.length > 40
            ? matched.description.slice(0, 155)
            : `Wholesale ${matched.name} from SRI FABRIC Surat. Direct B2B bulk sourcing, fabric swatch requests, and customized wholesale orders.`);
        const img = matched.primaryImageUrl || '/slides/hero-fabrics-home.jpg';
        return {
          path: cleanPath,
          title,
          description,
          keywords: `${matched.name}, ${matched.name} wholesale, ${matched.fabricType || 'textile'} Surat, wholesale fabric Surat, SRI FABRIC Surat`,
          canonicalPath: `/fabrics/${matched.slug}`,
          ogImage: img,
          ogImageAlt: `${matched.name} — SRI FABRIC Surat`,
          ogType: 'product',
          robots: DEFAULT_ROBOTS,
          jsonLd: {
            '@context': 'https://schema.org',
            '@type': 'Product',
            name: matched.name,
            description,
            image: img.startsWith('http') ? img : `${SITE_URL}${img.startsWith('/') ? img : `/${img}`}`,
            sku: matched.designId || matched.slug,
            brand: { '@type': 'Brand', name: SITE_NAME },
            url: `${SITE_URL}/fabrics/${matched.slug}`,
          },
        };
      }
    } catch {
      // Fallback to fabrics page metadata if Excel parsing fails
    }
  }

  // 2. Dynamic Blog Detail Route (/blog/:slug)
  if (cleanPath.startsWith('/blog/')) {
    const slug = cleanPath.replace('/blog/', '');
    const post = FALLBACK_BLOG_POSTS.find((p) => p.slug === slug);
    if (post) {
      return {
        path: cleanPath,
        title: `${post.title} | ${SITE_NAME}`,
        description: (post.excerpt || post.title).slice(0, 158),
        keywords: `${post.tags || ''}, SRI FABRIC blog, textile sourcing Surat, fabric wholesale India`.replace(/^,\s*/, ''),
        canonicalPath: `/blog/${post.slug}`,
        ogImage: post.featuredImageUrl || '/blog2.webp',
        ogImageAlt: post.title,
        ogType: 'article',
        robots: DEFAULT_ROBOTS,
        jsonLd: {
          '@context': 'https://schema.org',
          '@type': 'Article',
          headline: post.title,
          description: post.excerpt,
          image: `${SITE_URL}${post.featuredImageUrl || '/blog2.webp'}`,
          author: { '@type': 'Organization', name: SITE_NAME },
          publisher: { '@type': 'Organization', name: SITE_NAME },
          mainEntityOfPage: `${SITE_URL}/blog/${post.slug}`,
        },
      };
    }
  }

  // 3. Location Hub Routes (/locations/:slug or shorthand aliases)
  const locationSlug =
    LOCATION_ALIAS_MAP[cleanPath] ||
    (cleanPath.startsWith('/locations/') ? cleanPath.replace('/locations/', '') : null);

  if (locationSlug && SEO_LOCATIONS[locationSlug]) {
    const loc = SEO_LOCATIONS[locationSlug];
    return {
      path: cleanPath,
      title: loc.metaTitle,
      description: loc.metaDescription.slice(0, 160),
      keywords: `wholesale fabrics ${loc.name}, wholesale sarees ${loc.name}, B2B textile supplier ${loc.name}, fabric wholesale Surat to ${loc.name}`,
      canonicalPath: cleanPath.startsWith('/locations/') ? cleanPath : `/locations/${locationSlug}`,
      ogImage: '/slides/hero-fabrics-home.jpg',
      ogImageAlt: `SRI FABRIC Wholesale Textile Supply — ${loc.name}`,
      ogType: 'website',
      robots: DEFAULT_ROBOTS,
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'WebPage',
        name: loc.metaTitle,
        description: loc.metaDescription,
        url: `${SITE_URL}/locations/${locationSlug}`,
      },
    };
  }

  // 4. Static Core Multi-Page Routes (HOME, SAREE, FABRIC, TOP + DUPATTA, MANUFACTURING, ABOUT US, CONTACT, etc.)
  return resolveStaticPageSeo(cleanPath);
}

/**
 * Injects route-specific SEO tags (<title>, meta description, keywords, robots, canonical,
 * OpenGraph, Twitter Card, and Schema.org JSON-LD) directly into the HTML document on the server
 * so search engines and social scrapers receive true multi-page metadata on initial load.
 */
export function injectRouteSeoHtml(
  htmlTemplate: string,
  rawPathname: string,
  originOverride?: string
): string {
  const seo = resolveDynamicServerSeo(rawPathname);
  const canonicalOrigin = (originOverride || SITE_URL).replace(/\/+$/, '');
  const canonicalUrl = `${canonicalOrigin}${
    seo.canonicalPath.startsWith('/') ? seo.canonicalPath : `/${seo.canonicalPath}`
  }`;
  const ogImageUrl = seo.ogImage.startsWith('http')
    ? seo.ogImage
    : `${canonicalOrigin}${seo.ogImage.startsWith('/') ? seo.ogImage : `/${seo.ogImage}`}`;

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
