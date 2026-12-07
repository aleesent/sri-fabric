import React, { useEffect } from 'react';
import { DEFAULT_ROBOTS, PAGE_SEO_CONFIG, SITE_NAME, SITE_URL } from '../config/seoPages.ts';

export interface SEOHeadProps {
  title?: string;
  description?: string;
  keywords?: string;
  canonicalPath?: string;
  ogImage?: string;
  ogImageAlt?: string;
  ogType?: 'website' | 'article' | 'product';
  robots?: string;
  jsonLd?: Record<string, any> | Array<Record<string, any>>;
}

const HOME_SEO = PAGE_SEO_CONFIG['/'];

export const SEOHead: React.FC<SEOHeadProps> = ({
  title = HOME_SEO.title,
  description = HOME_SEO.description,
  keywords = HOME_SEO.keywords,
  canonicalPath,
  ogImage = HOME_SEO.ogImage,
  ogImageAlt = HOME_SEO.ogImageAlt,
  ogType = 'website',
  robots = DEFAULT_ROBOTS,
  jsonLd,
}) => {
  useEffect(() => {
    // 1. Update document title
    document.title = title;

    const setMetaTag = (selector: string, attr: string, value: string) => {
      let el = document.querySelector(selector) as HTMLMetaElement | null;
      if (!el) {
        el = document.createElement('meta');
        if (selector.startsWith('meta[name=')) {
          const match = selector.match(/name="([^"]+)"/);
          if (match) el.setAttribute('name', match[1]);
        } else if (selector.startsWith('meta[property=')) {
          const match = selector.match(/property="([^"]+)"/);
          if (match) el.setAttribute('property', match[1]);
        }
        document.head.appendChild(el);
      }
      el.setAttribute(attr, value);
    };

    // 2. Standard invisible <head> SEO Meta Tags (never shown in web frontend)
    setMetaTag('meta[name="description"]', 'content', description);
    setMetaTag('meta[name="keywords"]', 'content', keywords);
    setMetaTag('meta[name="robots"]', 'content', robots);
    setMetaTag('meta[name="author"]', 'content', 'SRI FABRIC Surat');
    setMetaTag('meta[name="publisher"]', 'content', SITE_NAME);

    // 3. Geographic / Local B2B SEO Tags
    setMetaTag('meta[name="geo.region"]', 'content', 'IN-GJ');
    setMetaTag('meta[name="geo.placename"]', 'content', 'Surat, Gujarat, India');
    setMetaTag('meta[name="geo.position"]', 'content', '21.1959;72.8302');
    setMetaTag('meta[name="ICBM"]', 'content', '21.1959, 72.8302');

    // 4. OpenGraph Tags
    setMetaTag('meta[property="og:title"]', 'content', title);
    setMetaTag('meta[property="og:description"]', 'content', description);
    setMetaTag('meta[property="og:type"]', 'content', ogType);
    setMetaTag('meta[property="og:locale"]', 'content', 'en_IN');
    setMetaTag('meta[property="og:site_name"]', 'content', SITE_NAME);

    const isLocal =
      typeof window !== 'undefined' &&
      (window.location.hostname === 'localhost' ||
        window.location.hostname === '127.0.0.1' ||
        window.location.hostname.includes('run.app'));
    const origin = isLocal ? window.location.origin : SITE_URL;

    const resolvedCanonical = canonicalPath
      ? `${origin}${canonicalPath.startsWith('/') ? canonicalPath : `/${canonicalPath}`}`
      : typeof window !== 'undefined'
      ? `${origin}${window.location.pathname}`
      : `${SITE_URL}/`;

    setMetaTag('meta[property="og:url"]', 'content', resolvedCanonical);

    const resolvedImage = ogImage.startsWith('http')
      ? ogImage
      : `${origin}${ogImage.startsWith('/') ? ogImage : `/${ogImage}`}`;
    setMetaTag('meta[property="og:image"]', 'content', resolvedImage);
    setMetaTag('meta[property="og:image:alt"]', 'content', ogImageAlt || title);

    // 5. Twitter / X Card Tags
    setMetaTag('meta[name="twitter:card"]', 'content', 'summary_large_image');
    setMetaTag('meta[name="twitter:title"]', 'content', title);
    setMetaTag('meta[name="twitter:description"]', 'content', description);
    setMetaTag('meta[name="twitter:image"]', 'content', resolvedImage);
    setMetaTag('meta[name="twitter:image:alt"]', 'content', ogImageAlt || title);

    // 6. Canonical Link Tag + Regional hreflang Signals
    let canonicalLink = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!canonicalLink) {
      canonicalLink = document.createElement('link');
      canonicalLink.setAttribute('rel', 'canonical');
      document.head.appendChild(canonicalLink);
    }
    canonicalLink.setAttribute('href', resolvedCanonical);

    const setHreflang = (lang: string, href: string) => {
      let el = document.querySelector(
        `link[rel="alternate"][hreflang="${lang}"]`
      ) as HTMLLinkElement | null;
      if (!el) {
        el = document.createElement('link');
        el.setAttribute('rel', 'alternate');
        el.setAttribute('hreflang', lang);
        document.head.appendChild(el);
      }
      el.setAttribute('href', href);
    };
    setHreflang('en-IN', resolvedCanonical);
    setHreflang('x-default', resolvedCanonical);

    // 7. Route-specific Schema.org JSON-LD (replaces server-injected tag cleanly without duplicates)
    const legacyDynamic = document.getElementById('dynamic-page-jsonld');
    if (legacyDynamic) legacyDynamic.remove();

    let scriptTag = document.getElementById('route-page-jsonld') as HTMLScriptElement | null;
    const hasJsonLd = Array.isArray(jsonLd) ? jsonLd.length > 0 : Boolean(jsonLd);
    if (hasJsonLd && jsonLd) {
      if (!scriptTag) {
        scriptTag = document.createElement('script');
        scriptTag.id = 'route-page-jsonld';
        scriptTag.type = 'application/ld+json';
        document.head.appendChild(scriptTag);
      }
      scriptTag.textContent = JSON.stringify(jsonLd);
    } else if (scriptTag) {
      scriptTag.remove();
    }
  }, [title, description, keywords, canonicalPath, ogImage, ogImageAlt, ogType, robots, jsonLd]);

  return null;
};
