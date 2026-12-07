import { db, isDatabaseConfigured } from '../db/index.ts';
import { fabrics, blogPosts } from '../db/schema.ts';
import { eq } from 'drizzle-orm';
import { FALLBACK_BLOG_POSTS, loadFabricsFromExcel } from './fallbackData.ts';
import { PAGE_SEO_CONFIG } from '../config/seoPages.ts';

const CANONICAL_ORIGIN = 'https://www.srifabric.com';

interface CatalogProductRecord {
  id: number | string;
  name: string;
  slug: string;
  url: string;
  category: string;
  fabric_type: string;
  design_id?: string;
  composition?: string;
  description: string;
  image_url?: string;
  availability: string;
  order_model: string;
  enquiry_url: string;
}

function resolveBaseUrl(baseUrl?: string): string {
  if (!baseUrl) return CANONICAL_ORIGIN;
  const clean = baseUrl.replace(/\/+$/, '');
  if (clean.includes('localhost') || clean.includes('127.0.0.1') || clean.includes('0.0.0.0')) {
    return CANONICAL_ORIGIN;
  }
  return clean;
}

function classifyProductCategory(fabricType?: string, keywords?: string, name?: string): string {
  const ft = (fabricType || '').toLowerCase();
  const kw = (keywords || '').toLowerCase();
  const nm = (name || '').toLowerCase();

  if (ft.includes('saree') || kw.includes('sri-sar')) return 'Sarees';
  if (ft.includes('top') || ft.includes('dupatta') || nm.includes('kurta set') || kw.includes('sri-td')) {
    return 'Top + Dupatta Sets';
  }
  if (ft.includes('fabric') || ft.includes('printed') || kw.includes('sri-fab')) {
    return 'Fabric Yardages';
  }
  return fabricType || 'Ethnic Textiles';
}

export async function loadCatalogProducts(origin = CANONICAL_ORIGIN): Promise<CatalogProductRecord[]> {
  const productMap = new Map<string, CatalogProductRecord>();

  // 1. Load verified Excel catalog items
  try {
    const excelFabs = loadFabricsFromExcel();
    for (const f of excelFabs) {
      if (!f.slug || !f.name) continue;
      const category = classifyProductCategory(f.fabricType, f.keywords, f.name);
      const rawImg =
        f.primaryImageUrl ||
        (f.images && f.images[0]
          ? typeof f.images[0] === 'string'
            ? f.images[0]
            : (f.images[0] as any).imageUrl
          : undefined);
      const imageUrl = rawImg
        ? rawImg.startsWith('http')
          ? rawImg
          : `${origin}${rawImg.startsWith('/') ? rawImg : `/${rawImg}`}`
        : undefined;

      productMap.set(f.slug, {
        id: f.id,
        name: f.name,
        slug: f.slug,
        url: `${origin}/fabrics/${f.slug}`,
        category,
        fabric_type: f.fabricType || category,
        ...(f.designId ? { design_id: f.designId } : {}),
        ...(f.composition ? { composition: f.composition } : {}),
        description: (f.description || `${f.name} — B2B wholesale textile supplied by SRI FABRIC, Surat.`).trim(),
        ...(imageUrl ? { image_url: imageUrl } : {}),
        availability: 'Wholesale B2B Enquiry',
        order_model: 'Ready-Stock & Made-to-Order',
        enquiry_url: `${origin}/contact`,
      });
    }
  } catch {
    // continue with DB if available
  }

  // 2. Overlay active database records if configured
  try {
    if (isDatabaseConfigured()) {
      const dbFabs = await db
        .select()
        .from(fabrics)
        .where(eq(fabrics.isActive, true));

      for (const f of dbFabs) {
        if (!f.slug || !f.name) continue;
        const category = classifyProductCategory(f.fabricType || undefined, f.keywords || undefined, f.name);
        const imageUrl = f.primaryImageUrl
          ? f.primaryImageUrl.startsWith('http')
            ? f.primaryImageUrl
            : `${origin}${f.primaryImageUrl.startsWith('/') ? f.primaryImageUrl : `/${f.primaryImageUrl}`}`
          : undefined;

        const existing = productMap.get(f.slug);
        const designId =
          existing?.design_id ||
          (f.keywords && /^SRI-/i.test(f.keywords.trim()) ? f.keywords.trim() : undefined);

        productMap.set(f.slug, {
          id: f.id,
          name: f.name,
          slug: f.slug,
          url: `${origin}/fabrics/${f.slug}`,
          category,
          fabric_type: f.fabricType || category,
          ...(designId ? { design_id: designId } : {}),
          ...(f.composition ? { composition: f.composition } : {}),
          description: (f.description || `${f.name} — B2B wholesale textile supplied by SRI FABRIC, Surat.`).trim(),
          ...(imageUrl ? { image_url: imageUrl } : {}),
          availability: 'Wholesale B2B Enquiry',
          order_model: 'Ready-Stock & Made-to-Order',
          enquiry_url: `${origin}/contact`,
        });
      }
    }
  } catch {
    // Excel catalog already loaded
  }

  return Array.from(productMap.values());
}

/**
 * Generates standards-compliant llms.txt (https://llmstxt.org/) with accurate, verified SRI FABRIC data.
 */
export function generateLlmsTxt(baseUrl?: string): string {
  const origin = resolveBaseUrl(baseUrl);

  return `# SRI FABRIC

> SRI FABRIC is a B2B textile wholesale supplier, ethnic wear wholesaler, and textile production partner based in Surat, Gujarat, India. We supply wholesale sarees, printed fabric yardages, top + dupatta sets, and customized B2B textile production solutions to retailers, boutiques, distributors, and fashion brands across India and international markets.

## Business Information

- **Brand Name**: SRI FABRIC
- **Location**: Ring Road Textile Market, Surat - 395002, Gujarat, India
- **Business Model**: B2B Wholesale Supply, Ready-Stock Collections, Made-to-Order Textile Production, Customized Textile Solutions
- **Phone / WhatsApp**: +91 98751 98837
- **Email**: info@srifabrics.com
- **Business Hours**: Monday – Saturday, 9:30 AM – 7:30 PM IST
- **LinkedIn**: https://www.linkedin.com/company/sri-fabrics/
- **Website**: ${origin}/

## Core Pages

- [Home](${origin}/): Overview of SRI FABRIC wholesale sarees, fabric yardages, top + dupatta collections, and Surat B2B textile sourcing.
- [Sarees](${origin}/sarees): Wholesale saree catalogue including Dola silk, Organza, Jacquard, Banarasi, bridal, and festive sarees.
- [Fabrics](${origin}/fabrics): Direct-mill wholesale printed and dyed fabric yardages including Chinon, Georgette, Organza, Silk, Mul Cotton, and Modal.
- [Top + Dupatta Sets](${origin}/top-dupatta): Wholesale unstitched top + dupatta suit sets, muslin sets, and coordinated ethnic wear materials.
- [Manufacturing & Production](${origin}/manufacturing): Ready-stock collections, made-to-order production, customized textile solutions, and our 5-stage sourcing & production workflow.
- [About Us](${origin}/about): Company background, digital fabric designing & printing studio, and founder story of Mr. Jignesh Mehta (founded in 2015).
- [Contact](${origin}/contact): B2B wholesale enquiries, sample swatch requests, WhatsApp advisory desk, and Surat Ring Road Textile Market office details.

## Additional Resources

- [Collections](${origin}/collections): Curated wholesale textile collections by weave and occasion.
- [Pure Silk Collection](${origin}/collections/pure-silk): Wholesale Banarasi, Katan, and Dola silk sarees and fabric yardages from Surat.
- [Royal Chinon Collection](${origin}/collections/royal-chinon): Wholesale printed and dyed Chinon fabrics for ethnic wear and boutiques.
- [Organza Collection](${origin}/collections/organza): Wholesale silk organza and tissue organza fabrics and festive sarees.
- [Georgette Luxe Collection](${origin}/collections/georgette-luxe): Wholesale digital-printed and dyed viscose georgette yardages.
- [Textile Insights & Blog](${origin}/blog): B2B textile sourcing guides and industry insights from Surat.
- [Regional Sourcing Hubs](${origin}/locations/india): Wholesale supply information for Surat, Gujarat, Mumbai, Delhi NCR, Ahmedabad, Jaipur, Bengaluru, and pan-India dispatch.

## B2B Capabilities

- **Ready-Stock Collections**: Wholesale sarees, fabric yardages, top + dupatta sets, and ethnic wear materials available for bulk purchasing.
- **Made-to-Order Production**: Textile development according to buyer fabric selection, designs, colors, and product specifications.
- **Customized Textile Solutions**: Collaborative discussion of fabric requirements, print preferences, and bulk order coordination.
- **5-Stage Production Workflow**: Fabric Sourcing & Selection -> Design & Product Development -> Processing & Production -> Quality Inspection -> Packaging & Bulk Dispatch.

## Machine-Readable Endpoints

- [AI Product & Page Catalog (JSON)](${origin}/ai-catalog.json): Structured JSON directory of SRI FABRIC pages, product categories, and active wholesale catalog items.
- [XML Sitemap](${origin}/sitemap.xml): Complete index of public pages, blog articles, regional sourcing hubs, and product listings.
`;
}

/**
 * Generates schema-valid /ai-catalog.json using verified SRI FABRIC pages, categories, and catalog items.
 */
export async function generateAiCatalogJson(baseUrl?: string): Promise<Record<string, unknown>> {
  const origin = resolveBaseUrl(baseUrl);
  const products = await loadCatalogProducts(origin);

  const categoryCounts = new Map<string, number>();
  for (const p of products) {
    categoryCounts.set(p.category, (categoryCounts.get(p.category) || 0) + 1);
  }

  let articles = FALLBACK_BLOG_POSTS.map((b) => ({
    title: b.title,
    slug: b.slug,
    url: `${origin}/blog/${b.slug}`,
    excerpt: b.excerpt,
  }));

  try {
    if (isDatabaseConfigured()) {
      const dbBlogs = await db
        .select({ slug: blogPosts.slug, title: blogPosts.title, excerpt: blogPosts.excerpt })
        .from(blogPosts)
        .where(eq(blogPosts.status, 'PUBLISHED'));
      if (dbBlogs.length > 0) {
        articles = dbBlogs.map((b) => ({
          title: b.title,
          slug: b.slug,
          url: `${origin}/blog/${b.slug}`,
          excerpt: b.excerpt || '',
        }));
      }
    }
  } catch {
    // use fallback blog posts
  }

  const coreRoutes = [
    '/',
    '/sarees',
    '/fabrics',
    '/top-dupatta',
    '/manufacturing',
    '/about',
    '/contact',
    '/collections',
    '/collections/pure-silk',
    '/collections/royal-chinon',
    '/collections/organza',
    '/collections/georgette-luxe',
    '/blog',
  ];
  const pages = coreRoutes
    .filter((route) => Boolean(PAGE_SEO_CONFIG[route]))
    .map((route) => {
      const cfg = PAGE_SEO_CONFIG[route];
      return {
        path: route,
        url: `${origin}${route}`,
        title: cfg.title,
        description: cfg.description,
      };
    });

  return {
    schema_version: '1.0',
    catalog_type: 'b2b-textile-wholesale',
    name: 'SRI FABRIC Wholesale Textile Catalog',
    description:
      'Structured B2B product and capability catalog for SRI FABRIC — Surat wholesale supplier of sarees, printed fabric yardages, top + dupatta sets, and customized textile production.',
    url: `${origin}/`,
    updated_at: new Date().toISOString(),
    organization: {
      name: 'SRI FABRIC',
      alternate_names: ['Sri Fabric Surat', 'Sri Fabrics B2B'],
      website: `${origin}/`,
      industry: 'B2B Textile Wholesale, Ethnic Wear Wholesale & Textile Production',
      founded: '2015',
      address: {
        street: 'Ring Road Textile Market',
        city: 'Surat',
        state: 'Gujarat',
        postal_code: '395002',
        country: 'IN',
      },
      contact: {
        phone: '+91 98751 98837',
        whatsapp: 'https://wa.me/919875198837',
        email: 'info@srifabrics.com',
        enquiry_page: `${origin}/contact`,
        hours: 'Monday - Saturday, 09:30 - 19:30 IST',
      },
      social: {
        linkedin: 'https://www.linkedin.com/company/sri-fabrics/',
      },
    },
    capabilities: [
      {
        id: 'ready-stock',
        name: 'Ready-Stock Collections',
        description:
          'Wholesale sarees, fabrics, kurti sets, and ethnic wear materials available for bulk purchasing.',
      },
      {
        id: 'made-to-order',
        name: 'Made-to-Order Production',
        description:
          'Textile collection development according to buyer fabric selection, designs, colors, and product specifications.',
      },
      {
        id: 'customized-solutions',
        name: 'Customized Textile Solutions',
        description:
          'Collaborative B2B support for product specifications, fabric requirements, design preferences, and bulk order coordination.',
      },
    ],
    endpoints: {
      llms_txt: `${origin}/llms.txt`,
      ai_catalog: `${origin}/ai-catalog.json`,
      sitemap: `${origin}/sitemap.xml`,
      search_url_template: `${origin}/search?search={query}`,
    },
    pages,
    categories: [
      {
        id: 'sarees',
        name: 'Sarees',
        url: `${origin}/sarees`,
        product_count: categoryCounts.get('Sarees') || 0,
      },
      {
        id: 'fabrics',
        name: 'Fabric Yardages',
        url: `${origin}/fabrics`,
        product_count: categoryCounts.get('Fabric Yardages') || 0,
      },
      {
        id: 'top-dupatta',
        name: 'Top + Dupatta Sets',
        url: `${origin}/top-dupatta`,
        product_count: categoryCounts.get('Top + Dupatta Sets') || 0,
      },
    ],
    total_products: products.length,
    products,
    articles,
  };
}
