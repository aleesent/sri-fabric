export interface PageSeoConfig {
  path: string;
  title: string;
  description: string;
  keywords: string;
  canonicalPath: string;
  ogImage: string;
  ogImageAlt: string;
  ogType: 'website' | 'article' | 'product';
  robots?: string;
  jsonLd: Record<string, any> | Array<Record<string, any>>;
}

export const SITE_URL = 'https://www.srifabric.com';
export const SITE_NAME = 'SRI FABRIC';
export const DEFAULT_ROBOTS =
  'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';

export const ORGANIZATION_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  '@id': `${SITE_URL}/#organization`,
  name: 'SRI FABRIC',
  alternateName: ['Sri Fabric Surat', 'Sri Fabrics B2B', 'SRI Fabrics'],
  url: SITE_URL,
  logo: {
    '@type': 'ImageObject',
    url: `${SITE_URL}/logo.png`,
    width: 512,
    height: 512,
  },
  foundingDate: '2015',
  founder: {
    '@type': 'Person',
    name: 'Mr. Jignesh Mehta',
    jobTitle: 'Founder',
  },
  email: 'info@srifabrics.com',
  telephone: '+91-98751-98837',
  description:
    'B2B textile wholesale supplier, ethnic wear wholesaler, and textile production partner based in Surat, Gujarat, India specializing in wholesale sarees, fabrics, top + dupatta sets, and digital fabric printing.',
  address: {
    '@type': 'PostalAddress',
    streetAddress: 'Ring Road Textile Market',
    addressLocality: 'Surat',
    addressRegion: 'Gujarat',
    postalCode: '395002',
    addressCountry: 'IN',
  },
  contactPoint: [
    {
      '@type': 'ContactPoint',
      telephone: '+91-98751-98837',
      email: 'info@srifabrics.com',
      contactType: 'sales',
      areaServed: ['IN', 'Worldwide'],
      availableLanguage: ['English', 'Hindi', 'Gujarati'],
    },
  ],
  sameAs: ['https://www.linkedin.com/company/sri-fabrics/'],
};

export const WHOLESALE_STORE_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'WholesaleStore',
  '@id': `${SITE_URL}/#store`,
  name: 'SRI FABRIC – Surat Textile Wholesale & Production',
  url: SITE_URL,
  image: `${SITE_URL}/slides/hero-fabrics-home.jpg`,
  telephone: '+91-98751-98837',
  email: 'info@srifabrics.com',
  priceRange: '₹₹',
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
  openingHoursSpecification: [
    {
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
      opens: '09:30',
      closes: '19:30',
    },
  ],
  areaServed: ['Surat', 'Gujarat', 'India', 'Worldwide'],
};

export const createBreadcrumb = (items: Array<{ name: string; path: string }>) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: items.map((item, idx) => ({
    '@type': 'ListItem',
    position: idx + 1,
    name: item.name,
    item: `${SITE_URL}${item.path}`,
  })),
});

export const PAGE_SEO_CONFIG: Record<string, PageSeoConfig> = {
  '/': {
    path: '/',
    title: 'SRI FABRIC – Wholesale Fabrics & Sarees Supplier in Surat',
    description:
      'Source wholesale sarees, printed fabric yardages, top + dupatta sets & custom B2B textile production directly from SRI FABRIC in Surat, Gujarat.',
    keywords:
      'SRI FABRIC, fabric wholesale Surat, wholesale sarees Surat, B2B fabric Surat, textile manufacturer in Surat, textile wholesale supplier in Surat, ethnic wear wholesale, bulk fabric supplier India, digital printed fabrics Surat, top dupatta wholesale Surat, Ring Road textile market Surat, textile sourcing India',
    canonicalPath: '/',
    ogImage: '/slides/hero-fabrics-home.jpg',
    ogImageAlt: 'SRI FABRIC Surat — B2B Wholesale Sarees, Fabrics & Ethnic Textiles',
    ogType: 'website',
    robots: DEFAULT_ROBOTS,
    jsonLd: [
      ORGANIZATION_SCHEMA,
      WHOLESALE_STORE_SCHEMA,
      {
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        '@id': `${SITE_URL}/#website`,
        url: `${SITE_URL}/`,
        name: 'SRI FABRIC',
        inLanguage: 'en-IN',
        publisher: { '@id': `${SITE_URL}/#organization` },
        potentialAction: {
          '@type': 'SearchAction',
          target: `${SITE_URL}/search?search={search_term_string}`,
          'query-input': 'required name=search_term_string',
        },
      },
      {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: [
          {
            '@type': 'Question',
            name: 'Why is SRI FABRIC regarded as a leading fabric wholesaler and manufacturer in Surat?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'Operating in the heart of Surat’s Ring Road Textile Market, SRI FABRIC combines modern rapier and Jacquard weaving with industrial-grade digital textile printing, supplying boutiques, retailers, and garment manufacturers with direct mill pricing and dependable delivery.',
            },
          },
          {
            '@type': 'Question',
            name: 'What is the Minimum Order Quantity (MOQ) for wholesale fabrics, sarees, and suits?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'For catalogued ready-stock fabrics and running saree collections, standard MOQ starts from 50 to 100 meters per design or 10–20 sarees per set, with customized MOQs available for made-to-order production.',
            },
          },
          {
            '@type': 'Question',
            name: 'Can fashion designers, boutiques, and apparel brands request physical fabric sample swatches?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'Yes. SRI FABRIC provides curated swatch folders, feeler cuts, and digital strike-offs delivered directly to design studios and production facilities across India and worldwide.',
            },
          },
          {
            '@type': 'Question',
            name: 'What wholesale fabrics and ethnic collections are available at SRI FABRIC?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'SRI FABRIC supplies wholesale bridal and festive sarees, viscose chinon, organza, modal chanderi, georgette, crepe, digital printed dupattas, unstitched top + dupatta suits, and custom Jacquard woven textiles.',
            },
          },
          {
            '@type': 'Question',
            name: 'How fast are wholesale textile consignments dispatched from Surat to other cities?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'Bulk dispatches from Surat typically reach Mumbai and Ahmedabad within 24 hours, Delhi and Jaipur in 48 hours, and Bengaluru and Chennai in 48 to 72 hours with consignment tracking.',
            },
          },
          {
            '@type': 'Question',
            name: 'How can wholesale buyers submit bulk enquiries or schedule a mill visit in Surat?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'Wholesale buyers can submit bulk enquiries online, connect via WhatsApp at +91 98751 98837, or schedule a viewing at SRI FABRIC in Ring Road Textile Market, Surat.',
            },
          },
        ],
      },
    ],
  },

  '/sarees': {
    path: '/sarees',
    title: 'Wholesale Sarees Surat | Bulk Saree Supplier – SRI FABRIC',
    description:
      'Buy wholesale sarees direct from SRI FABRIC Surat. Explore Banarasi, Dola silk, organza, chinon & festive sarees for retailers, boutiques & B2B bulk orders.',
    keywords:
      'wholesale sarees Surat, wholesale saree supplier, Surat saree wholesaler, B2B saree supplier India, Banarasi sarees wholesale Surat, Dola silk saree wholesale, organza saree wholesale Surat, chinon saree supplier, bridal sarees wholesale, ethnic wear wholesale Surat, bulk sarees India',
    canonicalPath: '/sarees',
    ogImage: '/slides/saree-heritage.jpg',
    ogImageAlt: 'Wholesale Sarees Collection from SRI FABRIC Surat',
    ogType: 'website',
    robots: DEFAULT_ROBOTS,
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        '@id': `${SITE_URL}/sarees#webpage`,
        name: 'Wholesale Sarees Collection | SRI FABRIC Surat',
        description:
          'Wholesale sarees in Banarasi, Dola silk, tissue organza, chinon, and festive ethnic collections for B2B buyers across India and international markets.',
        url: `${SITE_URL}/sarees`,
        inLanguage: 'en-IN',
        isPartOf: { '@id': `${SITE_URL}/#website` },
        about: {
          '@type': 'OfferCatalog',
          name: 'SRI FABRIC Wholesale Sarees Catalogue',
        },
      },
      createBreadcrumb([
        { name: 'Home', path: '/' },
        { name: 'Sarees', path: '/sarees' },
      ]),
    ],
  },

  '/fabrics': {
    path: '/fabrics',
    title: 'Wholesale Fabrics Surat | Bulk Fabric Yardages – SRI FABRIC',
    description:
      'Explore B2B wholesale fabric yardages from Surat including pure silk, chinon, organza, georgette, cotton & custom digital printed textiles for brands.',
    keywords:
      'fabric wholesale Surat, wholesale fabrics Surat, B2B fabric Surat, bulk fabric supplier India, digital printed fabrics Surat, pure silk fabric wholesale, viscose chinon fabric Surat, organza fabric wholesale, georgette fabric supplier, dress material fabric wholesale, Surat textile market fabrics',
    canonicalPath: '/fabrics',
    ogImage: '/slides/hero-fabrics-2.jpg',
    ogImageAlt: 'Wholesale Fabric Yardages & Digital Printed Textiles — SRI FABRIC Surat',
    ogType: 'website',
    robots: DEFAULT_ROBOTS,
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        '@id': `${SITE_URL}/fabrics#webpage`,
        name: 'Wholesale Fabric Yardages | SRI FABRIC Surat',
        description:
          'Wholesale fabric yardages including pure silk, chinon, organza, georgette, cotton, and digital printed textiles for garment makers, boutiques, and retailers.',
        url: `${SITE_URL}/fabrics`,
        inLanguage: 'en-IN',
        isPartOf: { '@id': `${SITE_URL}/#website` },
        about: {
          '@type': 'OfferCatalog',
          name: 'SRI FABRIC Wholesale Fabric Yardages',
        },
      },
      createBreadcrumb([
        { name: 'Home', path: '/' },
        { name: 'Fabrics', path: '/fabrics' },
      ]),
    ],
  },

  '/top-dupatta': {
    path: '/top-dupatta',
    title: 'Top + Dupatta Sets Wholesale Surat | Suits – SRI FABRIC',
    description:
      'Browse wholesale unstitched top and dupatta sets from SRI FABRIC Surat. Curated cotton, muslin, silk blend & printed ethnic ensembles for boutiques.',
    keywords:
      'top dupatta wholesale Surat, unstitched suit sets wholesale Surat, wholesale kurti sets Surat, ethnic wear wholesale, muslin suit fabric wholesale, digital print dupatta wholesale, boutique dress material supplier Surat, wholesale salwar suit sets India, bulk ethnic suits Surat',
    canonicalPath: '/top-dupatta',
    ogImage: '/slides/hero-kurti-home.jpg',
    ogImageAlt: 'Wholesale Top + Dupatta Unstitched Suit Sets — SRI FABRIC Surat',
    ogType: 'website',
    robots: DEFAULT_ROBOTS,
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        '@id': `${SITE_URL}/top-dupatta#webpage`,
        name: 'Top + Dupatta Wholesale Sets | SRI FABRIC Surat',
        description:
          'Wholesale unstitched top and dupatta ensembles, kurti sets, and coordinated ethnic dress materials supplied from Surat for boutiques and retailers.',
        url: `${SITE_URL}/top-dupatta`,
        inLanguage: 'en-IN',
        isPartOf: { '@id': `${SITE_URL}/#website` },
        about: {
          '@type': 'OfferCatalog',
          name: 'SRI FABRIC Wholesale Top + Dupatta Catalogue',
        },
      },
      createBreadcrumb([
        { name: 'Home', path: '/' },
        { name: 'Top + Dupatta', path: '/top-dupatta' },
      ]),
    ],
  },

  '/manufacturing': {
    path: '/manufacturing',
    title: 'Textile Manufacturing & B2B Production Surat – SRI FABRIC',
    description:
      'Partner with SRI FABRIC Surat for ready-stock wholesale collections, made-to-order textile production, digital printing & customized B2B fabric sourcing.',
    keywords:
      'Textile Manufacturer in Surat, Textile Wholesale Supplier in Surat, B2B Fabric Surat, Fabric Wholesale Surat, Wholesale Saree Supplier, Ethnic Wear Wholesale, Textile Sourcing India, Bulk Fabric Supplier India, Made-to-Order Textile Production, custom textile production Surat',
    canonicalPath: '/manufacturing',
    ogImage: '/printing1.webp',
    ogImageAlt: 'SRI FABRIC Surat Manufacturing & Textile Production Capabilities',
    ogType: 'website',
    robots: DEFAULT_ROBOTS,
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'WebPage',
        '@id': `${SITE_URL}/manufacturing#webpage`,
        name: 'Manufacturing & Textile Production Capabilities | SRI FABRIC Surat',
        description:
          'Ready-stock wholesale collections, made-to-order textile production, and customized B2B textile sourcing solutions from SRI FABRIC in Surat, Gujarat, India.',
        url: `${SITE_URL}/manufacturing`,
        inLanguage: 'en-IN',
        isPartOf: { '@id': `${SITE_URL}/#website` },
        mainEntity: {
          '@type': 'Service',
          name: 'B2B Textile Sourcing & Made-to-Order Production',
          provider: { '@id': `${SITE_URL}/#organization` },
          areaServed: ['India', 'Worldwide'],
          serviceType: [
            'Ready-Stock Wholesale Collections',
            'Made-to-Order Textile Production',
            'Customized Textile Solutions',
          ],
        },
      },
      {
        '@context': 'https://schema.org',
        '@type': 'HowTo',
        name: 'SRI FABRIC Five-Stage Textile Sourcing & Production Process',
        description:
          'How SRI FABRIC manages wholesale and custom textile orders from fabric selection to organized bulk dispatch in Surat, Gujarat.',
        step: [
          {
            '@type': 'HowToStep',
            position: 1,
            name: 'Fabric Sourcing & Selection',
            text: 'Carefully source and select suitable textile materials according to product requirements, design preferences and buyer specifications.',
          },
          {
            '@type': 'HowToStep',
            position: 2,
            name: 'Design & Product Development',
            text: 'Develop textile collections, prints, patterns and product concepts suitable for different market segments.',
          },
          {
            '@type': 'HowToStep',
            position: 3,
            name: 'Processing & Production',
            text: 'Coordinate the required textile processing, finishing and production activities according to the selected product and order specifications.',
          },
          {
            '@type': 'HowToStep',
            position: 4,
            name: 'Quality Inspection',
            text: 'Inspect products for fabric appearance, print consistency, finishing, stitching (where applicable) and overall product quality.',
          },
          {
            '@type': 'HowToStep',
            position: 5,
            name: 'Packaging & Bulk Dispatch',
            text: 'Prepare completed orders for organized packaging and wholesale dispatch, ensuring proper coordination with buyers.',
          },
        ],
      },
      createBreadcrumb([
        { name: 'Home', path: '/' },
        { name: 'Manufacturing & Production', path: '/manufacturing' },
      ]),
    ],
  },

  '/about': {
    path: '/about',
    title: 'About SRI FABRIC | Digital Print & Textile Mill, Surat',
    description:
      'Discover SRI FABRIC Surat—founded in 2015 by Mr. Jignesh Mehta with 30 years of textile expertise in digital fabric printing and B2B wholesale supply.',
    keywords:
      'About SRI FABRIC, SRI FABRIC Surat, Jignesh Mehta SRI FABRIC, digital fabric printing Surat, textile company Surat Gujarat, custom fabric printing studio India, B2B textile partner Surat, Ring Road textile supplier',
    canonicalPath: '/about',
    ogImage: '/sri2.webp',
    ogImageAlt: 'About SRI FABRIC — Surat Textile & Digital Fabric Printing Partner',
    ogType: 'website',
    robots: DEFAULT_ROBOTS,
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'AboutPage',
        '@id': `${SITE_URL}/about#webpage`,
        name: 'About SRI FABRIC Surat',
        description:
          'About SRI FABRIC, our digital fabric designing and printing studio in Surat, founder Mr. Jignesh Mehta, and our quality-first B2B textile philosophy.',
        url: `${SITE_URL}/about`,
        inLanguage: 'en-IN',
        isPartOf: { '@id': `${SITE_URL}/#website` },
        mainEntity: ORGANIZATION_SCHEMA,
      },
      createBreadcrumb([
        { name: 'Home', path: '/' },
        { name: 'About Us', path: '/about' },
      ]),
    ],
  },

  '/contact': {
    path: '/contact',
    title: 'Contact SRI FABRIC Surat | Wholesale Quotes & Swatches',
    description:
      'Contact SRI FABRIC at Ring Road Textile Market, Surat for wholesale saree & fabric quotations, sample swatch folders, and custom B2B textile orders.',
    keywords:
      'contact SRI FABRIC, SRI FABRIC Surat address, Ring Road textile market Surat contact, wholesale fabric enquiry Surat, B2B saree supplier phone number, fabric sample swatch request India, Surat textile wholesale office',
    canonicalPath: '/contact',
    ogImage: '/blog1.webp',
    ogImageAlt: 'Contact SRI FABRIC Surat B2B Textile Wholesale Desk',
    ogType: 'website',
    robots: DEFAULT_ROBOTS,
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'ContactPage',
        '@id': `${SITE_URL}/contact#webpage`,
        name: 'Contact SRI FABRIC Surat',
        description:
          'Connect with SRI FABRIC in Surat, Gujarat for B2B wholesale fabric enquiries, swatch folders, and customized textile production consultations.',
        url: `${SITE_URL}/contact`,
        inLanguage: 'en-IN',
        isPartOf: { '@id': `${SITE_URL}/#website` },
        mainEntity: WHOLESALE_STORE_SCHEMA,
      },
      {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: [
          {
            '@type': 'Question',
            name: 'What is the Minimum Order Quantity (MOQ) for bulk fabric orders?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'For running catalog items, standard MOQ begins at 50–100 metres per color shade, and custom production MOQs are finalized based on buyer specifications.',
            },
          },
          {
            '@type': 'Question',
            name: 'How can I request physical sample swatches or shade cards?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'Use the Request Enquiry button anywhere on the site or contact our Surat B2B desk via phone or WhatsApp at +91 98751 98837 to request fabric swatches.',
            },
          },
          {
            '@type': 'Question',
            name: 'Can SRI Fabrics match custom color shades or specifications?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'Yes, share your Pantone reference, design preferences, or physical swatch with our Surat textile team to align specifications and shade palettes.',
            },
          },
        ],
      },
      createBreadcrumb([
        { name: 'Home', path: '/' },
        { name: 'Contact Us', path: '/contact' },
      ]),
    ],
  },

  '/collections': {
    path: '/collections',
    title: 'Wholesale Textile Collections & Lookbooks – SRI FABRIC',
    description:
      'Explore curated wholesale silk, royal chinon, organza & georgette textile collections from SRI FABRIC Surat for boutiques, designers & bulk buyers.',
    keywords:
      'textile collections Surat, wholesale saree lookbook, silk fabric collections, organza textile collection, chinon fabrics Surat, B2B ethnic wear lookbook',
    canonicalPath: '/collections',
    ogImage: '/slides/hero-fabrics-home.jpg',
    ogImageAlt: 'SRI FABRIC Curated Wholesale Textile Collections',
    ogType: 'website',
    robots: DEFAULT_ROBOTS,
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        '@id': `${SITE_URL}/collections#webpage`,
        name: 'Curated Textile Collections | SRI FABRIC Surat',
        description:
          'Curated fabric and saree capsules for boutiques, retailers, and fashion brands.',
        url: `${SITE_URL}/collections`,
        inLanguage: 'en-IN',
        isPartOf: { '@id': `${SITE_URL}/#website` },
      },
      createBreadcrumb([
        { name: 'Home', path: '/' },
        { name: 'Collections', path: '/collections' },
      ]),
    ],
  },

  '/collections/pure-silk': {
    path: '/collections/pure-silk',
    title: 'Pure Silk Wholesale Fabrics & Sarees Surat – SRI FABRIC',
    description:
      'Source pure mulberry, dola & katan silk wholesale fabrics and bridal sarees directly from SRI FABRIC Surat. Request swatch folders and B2B bulk pricing.',
    keywords:
      'pure silk wholesale Surat, mulberry silk fabric supplier India, dola silk wholesale, katan silk sarees Surat, bridal silk fabric B2B, SRI FABRIC pure silk',
    canonicalPath: '/collections/pure-silk',
    ogImage: '/slides/saree-heritage.jpg',
    ogImageAlt: 'Pure Silk Wholesale Collection — SRI FABRIC Surat',
    ogType: 'website',
    robots: DEFAULT_ROBOTS,
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        '@id': `${SITE_URL}/collections/pure-silk#webpage`,
        name: 'Pure Silk Wholesale Collection | SRI FABRIC Surat',
        description:
          'Pure mulberry, dola, and Banarasi katan silk wholesale fabrics and sarees sourced directly from Surat.',
        url: `${SITE_URL}/collections/pure-silk`,
        inLanguage: 'en-IN',
        isPartOf: { '@id': `${SITE_URL}/#website` },
      },
      createBreadcrumb([
        { name: 'Home', path: '/' },
        { name: 'Collections', path: '/collections' },
        { name: 'Pure Silk', path: '/collections/pure-silk' },
      ]),
    ],
  },

  '/collections/royal-chinon': {
    path: '/collections/royal-chinon',
    title: 'Royal Chinon Wholesale Fabrics Surat – SRI FABRIC',
    description:
      'Buy fluid royal viscose chinon fabrics & digital printed chinon yardages wholesale from SRI FABRIC Surat for anarkalis, sarees, kurtis & couture labels.',
    keywords:
      'chinon fabric wholesale Surat, royal viscose chinon supplier, digital print chinon fabric India, wholesale chinon sarees Surat, B2B chinon yardage, SRI FABRIC',
    canonicalPath: '/collections/royal-chinon',
    ogImage: '/slides/hero-fabrics-5.jpg',
    ogImageAlt: 'Royal Chinon Wholesale Fabric Collection — SRI FABRIC Surat',
    ogType: 'website',
    robots: DEFAULT_ROBOTS,
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        '@id': `${SITE_URL}/collections/royal-chinon#webpage`,
        name: 'Royal Chinon Wholesale Collection | SRI FABRIC Surat',
        description:
          'Fluid viscose chinon base fabrics and digital printed chinon collections for ethnic wear brands and boutiques.',
        url: `${SITE_URL}/collections/royal-chinon`,
        inLanguage: 'en-IN',
        isPartOf: { '@id': `${SITE_URL}/#website` },
      },
      createBreadcrumb([
        { name: 'Home', path: '/' },
        { name: 'Collections', path: '/collections' },
        { name: 'Royal Chinon', path: '/collections/royal-chinon' },
      ]),
    ],
  },

  '/collections/organza': {
    path: '/collections/organza',
    title: 'Organza & Tissue Wholesale Fabrics Surat – SRI FABRIC',
    description:
      'Explore translucent glass organza, tissue organza & digital printed organza fabrics wholesale from SRI FABRIC Surat for modern sarees and designer wear.',
    keywords:
      'organza fabric wholesale Surat, tissue organza supplier India, glass organza sarees wholesale, digital print organza Surat, B2B organza yardages, SRI FABRIC',
    canonicalPath: '/collections/organza',
    ogImage: '/slides/hero-sarees-2.jpg',
    ogImageAlt: 'Organza & Tissue Wholesale Collection — SRI FABRIC Surat',
    ogType: 'website',
    robots: DEFAULT_ROBOTS,
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        '@id': `${SITE_URL}/collections/organza#webpage`,
        name: 'Organza Wholesale Collection | SRI FABRIC Surat',
        description:
          'Translucent glass organzas, tissue organza, and printed saree textiles supplied wholesale from Surat.',
        url: `${SITE_URL}/collections/organza`,
        inLanguage: 'en-IN',
        isPartOf: { '@id': `${SITE_URL}/#website` },
      },
      createBreadcrumb([
        { name: 'Home', path: '/' },
        { name: 'Collections', path: '/collections' },
        { name: 'Organza', path: '/collections/organza' },
      ]),
    ],
  },

  '/collections/georgette-luxe': {
    path: '/collections/georgette-luxe',
    title: 'Georgette Luxe Wholesale Fabrics Surat – SRI FABRIC',
    description:
      'Source high-twist crepe georgette & digital printed georgette fabrics wholesale from SRI FABRIC Surat with superior bounce, drape & vibrant dye retention.',
    keywords:
      'georgette fabric wholesale Surat, viscose georgette supplier India, digital printed georgette Surat, crepe georgette B2B wholesale, saree georgette yardage',
    canonicalPath: '/collections/georgette-luxe',
    ogImage: '/slides/hero-fabrics-2.jpg',
    ogImageAlt: 'Georgette Luxe Wholesale Collection — SRI FABRIC Surat',
    ogType: 'website',
    robots: DEFAULT_ROBOTS,
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        '@id': `${SITE_URL}/collections/georgette-luxe#webpage`,
        name: 'Georgette Luxe Wholesale Collection | SRI FABRIC Surat',
        description:
          'High-twist crepe and viscose georgette wholesale yardages engineered for graceful drape and digital prints.',
        url: `${SITE_URL}/collections/georgette-luxe`,
        inLanguage: 'en-IN',
        isPartOf: { '@id': `${SITE_URL}/#website` },
      },
      createBreadcrumb([
        { name: 'Home', path: '/' },
        { name: 'Collections', path: '/collections' },
        { name: 'Georgette Luxe', path: '/collections/georgette-luxe' },
      ]),
    ],
  },

  '/blog': {
    path: '/blog',
    title: 'Textile Sourcing & Wholesale Fabric Blog – SRI FABRIC',
    description:
      'Read B2B textile sourcing guides, Surat fabric wholesale market insights, digital printing tips & ethnic apparel advice from SRI FABRIC experts.',
    keywords:
      'textile blog India, fabric sourcing guide, Surat wholesale textile market tips, digital fabric printing guide, B2B textile insights, saree wholesale trends',
    canonicalPath: '/blog',
    ogImage: '/blog2.webp',
    ogImageAlt: 'SRI FABRIC Textile Insights & Sourcing Blog',
    ogType: 'website',
    robots: DEFAULT_ROBOTS,
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'Blog',
        '@id': `${SITE_URL}/blog#webpage`,
        name: 'SRI FABRIC Textile Insights & Sourcing Guide',
        description: 'B2B fabric sourcing guides and industry articles from Surat.',
        url: `${SITE_URL}/blog`,
        inLanguage: 'en-IN',
        publisher: { '@id': `${SITE_URL}/#organization` },
      },
      createBreadcrumb([
        { name: 'Home', path: '/' },
        { name: 'Blog', path: '/blog' },
      ]),
    ],
  },

  '/global-reach': {
    path: '/global-reach',
    title: 'International B2B Textile Supply from Surat – SRI FABRIC',
    description:
      'Partner with SRI FABRIC Surat for international B2B wholesale saree and fabric sourcing with organized export coordination for global buyers.',
    keywords:
      'Indian fabric export, textile export Surat, wholesale saree exporter India, international B2B fabric sourcing, Indian ethnic textile supplier worldwide',
    canonicalPath: '/about',
    ogImage: '/slides/hero-fabrics-home.jpg',
    ogImageAlt: 'SRI FABRIC International B2B Textile Supply from Surat',
    ogType: 'website',
    robots: DEFAULT_ROBOTS,
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'WebPage',
        name: 'International B2B Textile Supply | SRI FABRIC Surat',
        description:
          'Wholesale sarees, fabrics, and customized textile supply from Surat for domestic and international buyers.',
        url: `${SITE_URL}/about`,
        inLanguage: 'en-IN',
      },
      createBreadcrumb([
        { name: 'Home', path: '/' },
        { name: 'About Us', path: '/about' },
      ]),
    ],
  },

  '/search': {
    path: '/search',
    title: 'Search Wholesale Sarees, Fabrics & Suits – SRI FABRIC',
    description:
      'Search SRI FABRIC Surat wholesale catalogue across sarees, printed fabric yardages, and unstitched top + dupatta sets for bulk B2B orders.',
    keywords:
      'search wholesale sarees Surat, search fabric catalogue Surat, SRI FABRIC catalogue, bulk ethnic wear search India',
    canonicalPath: '/search',
    ogImage: '/slides/hero-fabrics-home.jpg',
    ogImageAlt: 'SRI FABRIC Complete Wholesale Catalogue Search',
    ogType: 'website',
    robots: 'noindex, follow',
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'SearchResultsPage',
        name: 'SRI FABRIC Catalogue Search',
        url: `${SITE_URL}/search`,
      },
      createBreadcrumb([
        { name: 'Home', path: '/' },
        { name: 'Catalogue Search', path: '/search' },
      ]),
    ],
  },
};

export const ROUTE_ALIASES: Record<string, string> = {
  '/home': '/',
  '/saree': '/sarees',
  '/shop': '/sarees',
  '/dresses': '/sarees',
  '/dress': '/sarees',
  '/kurti-set': '/sarees',
  '/kurti-sets': '/sarees',
  '/fabric': '/fabrics',
  '/top-dupatta-set': '/top-dupatta',
  '/topdupatta': '/top-dupatta',
  '/about-us': '/about',
  '/contact-us': '/contact',
  '/enquiry': '/contact',
  '/catalogue': '/search',
  '/all-products': '/search',
  '/all': '/search',
};

export const LOCATION_REDIRECT_MAP: Record<string, string> = {
  '/fabric-wholesale-surat': '/locations/surat',
  '/textile-wholesale-gujarat': '/locations/gujarat',
  '/b2b-fabric-ahmedabad': '/locations/ahmedabad',
  '/wholesale-fabric-mumbai': '/locations/mumbai',
  '/b2b-textile-delhi': '/locations/delhi',
  '/wholesale-fabric-jaipur': '/locations/jaipur',
  '/fabric-wholesale-bengaluru': '/locations/bengaluru',
  '/b2b-textile-india': '/locations/india',
  '/locations': '/locations/india',
};

export function normalizeSeoPathname(rawPath: string): string {
  const clean = (rawPath || '/').split('?')[0].split('#')[0].replace(/\/+$/, '') || '/';
  return ROUTE_ALIASES[clean] || LOCATION_REDIRECT_MAP[clean] || clean;
}

export function resolveStaticPageSeo(rawPath: string): PageSeoConfig {
  const clean = (rawPath || '/').split('?')[0].split('#')[0];
  if (clean.startsWith('/admin') || clean.startsWith('/arvexa')) {
    return {
      path: clean,
      title: 'Admin Console | SRI FABRIC',
      description: 'SRI FABRIC internal administration portal.',
      keywords: '',
      canonicalPath: clean,
      ogImage: '/slides/hero-fabrics-home.jpg',
      ogImageAlt: 'SRI FABRIC',
      ogType: 'website',
      robots: 'noindex, nofollow',
      jsonLd: [],
    };
  }

  const normalized = normalizeSeoPathname(clean);
  return PAGE_SEO_CONFIG[normalized] || PAGE_SEO_CONFIG['/'];
}
