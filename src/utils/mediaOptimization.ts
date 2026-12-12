// Media Optimization & Single-Video Playback Coordinator for SRI FABRIC
// Preserves visual quality while delivering responsive WebP/CDN sizes and Cloudinary f_auto,q_auto

const KNOWN_MOBILE_SLIDES = new Set([
  'hero-mobile-5',
  'hero-mobile-7',
  'hero-mobile-20',
  'hero-mobile-21',
  'hero-festive-mobile',
  'hero-collection-mobile',
]);

const KNOWN_DESKTOP_SLIDES = new Set([
  'hero-fabrics-5',
  'hero-sarees-7',
  'hero-desktop-20',
  'hero-desktop-21',
  'hero-festive-desktop',
  'hero-collection-desktop',
  'hero-fabrics-2',
  'hero-sarees-2',
  'hero-kurti-2',
  'hero-kurti-home',
  'hero-fabrics-home',
  'saree-heritage',
]);

/**
 * Ensures Cloudinary video URLs include f_auto,q_auto transformations for adaptive format & quality.
 * Leaves non-Cloudinary URLs (e.g., Shopify CDN, local files) untouched.
 */
export function optimizeCloudinaryVideoUrl(url: string): string {
  if (!url) return url;
  if (!url.includes('res.cloudinary.com') || !url.includes('/video/upload/')) {
    return url;
  }
  const uploadMarker = '/video/upload/';
  const idx = url.indexOf(uploadMarker);
  if (idx === -1) return url;

  const prefix = url.slice(0, idx + uploadMarker.length);
  const rest = url.slice(idx + uploadMarker.length);

  // Already optimized with f_auto and q_auto
  if (rest.startsWith('f_auto') && rest.includes('q_auto')) {
    return url;
  }

  return `${prefix}f_auto,q_auto/${rest}`;
}

// Local 360x640 faststart muted H.264 MP4s (~0.7–1.4 MB each vs 20–35 MB originals, 96% smaller)
const OPTIMIZED_SHOP_LOOK_MEDIA: Record<string, { videoUrl: string; posterUrl: string }> = {
  'https://cdn.shopify.com/videos/c/o/v/9c5e97fdbf72492ea9c182925aeca9ae.mp4': {
    videoUrl: '/videos/shop_look_1.mp4',
    posterUrl: '/videos/shop_look_1_poster.webp',
  },
  'https://cdn.shopify.com/videos/c/o/v/9ef07bb4e74149a2a30c679ff5e54cab.mp4': {
    videoUrl: '/videos/shop_look_2.mp4',
    posterUrl: '/videos/shop_look_2_poster.webp',
  },
  'https://cdn.shopify.com/videos/c/o/v/2b46d416b96a4dd4a637ce26f8265fdb.mp4': {
    videoUrl: '/videos/shop_look_3.mp4',
    posterUrl: '/videos/shop_look_3_poster.webp',
  },
  'https://cdn.shopify.com/videos/c/o/v/7b3afa21d1554b9687f0559053131a8b.mp4': {
    videoUrl: '/videos/shop_look_4.mp4',
    posterUrl: '/videos/shop_look_4_poster.webp',
  },
  'https://cdn.shopify.com/videos/c/o/v/35a397ea55c641b2b11aa1abfe5cae88.mp4': {
    videoUrl: '/videos/shop_look_5.mp4',
    posterUrl: '/videos/shop_look_5_poster.webp',
  },
  'https://cdn.shopify.com/videos/c/o/v/d60f0161d1a04c1290a64eb52b90fc91.mp4': {
    videoUrl: '/videos/shop_look_6.mp4',
    posterUrl: '/videos/shop_look_6_poster.webp',
  },
  'https://cdn.shopify.com/videos/c/o/v/591ab89897744b19a6ef55170576eb2a.mp4': {
    videoUrl: '/videos/shop_look_7.mp4',
    posterUrl: '/videos/shop_look_7_poster.webp',
  },
  'https://cdn.shopify.com/videos/c/o/v/fd24655c1b954ce1b45a73ef09af0dcb.mp4': {
    videoUrl: '/videos/shop_look_8.mp4',
    posterUrl: '/videos/shop_look_8_poster.webp',
  },
};

/**
 * Resolves a Shop the Look video URL to its lightweight faststart local MP4 + matching poster
 * when available, while preserving the original URL as an automatic fallback.
 */
export function resolveShopLookMedia(
  videoUrl: string,
  posterUrl?: string
): { videoUrl: string; fallbackVideoUrl?: string; posterUrl?: string } {
  const mapped = OPTIMIZED_SHOP_LOOK_MEDIA[videoUrl];
  if (mapped) {
    return {
      videoUrl: mapped.videoUrl,
      fallbackVideoUrl: videoUrl,
      posterUrl: mapped.posterUrl,
    };
  }
  return {
    videoUrl: optimizeCloudinaryVideoUrl(videoUrl),
    posterUrl,
  };
}

/**
 * Returns a responsive WebP srcSet for known local hero slide images, or undefined for custom uploads.
 */
export function getSlideWebpSrcSet(url?: string, isMobile = false): string | undefined {
  if (!url || !url.startsWith('/slides/')) return undefined;
  const match = url.match(/^\/slides\/([a-zA-Z0-9_-]+)\.(jpg|jpeg|png|webp)$/i);
  if (!match) return undefined;

  const base = match[1];
  if (isMobile && KNOWN_MOBILE_SLIDES.has(base)) {
    return `/slides/${base}-480w.webp 480w, /slides/${base}-768w.webp 768w, /slides/${base}.webp 1080w`;
  }
  if (KNOWN_DESKTOP_SLIDES.has(base)) {
    return `/slides/${base}-768w.webp 768w, /slides/${base}-1280w.webp 1280w, /slides/${base}.webp 1920w`;
  }
  if (KNOWN_MOBILE_SLIDES.has(base)) {
    return `/slides/${base}-480w.webp 480w, /slides/${base}-768w.webp 768w, /slides/${base}.webp 1080w`;
  }
  return undefined;
}

/**
 * Computes responsive srcSet & optimized src for product images (Pinterest CDN),
 * local campaign banners, and local posters without breaking fallback handling.
 */
export function getResponsiveImageConfig(
  src?: string | null,
  customSizes?: string
): { src?: string; srcSet?: string; sizes?: string } {
  if (!src) return { src: undefined };

  // 1. Pinterest CDN product images (736x -> responsive 236w / 474w / 736w)
  if (src.includes('i.pinimg.com/736x/')) {
    const w236 = src.replace('/736x/', '/236x/');
    const w474 = src.replace('/736x/', '/474x/');
    return {
      src: w474,
      srcSet: `${w236} 236w, ${w474} 474w, ${src} 736w`,
      sizes: customSizes || '(max-width: 640px) 46vw, (max-width: 1024px) 32vw, 280px',
    };
  }

  // 2. Local campaign & editorial banners with pre-generated responsive WebP sizes
  if (src === '/sri3.webp') {
    return {
      src: '/sri3-1280w.webp',
      srcSet: '/sri3-640w.webp 640w, /sri3-1280w.webp 1280w, /sri3.webp 1983w',
      sizes: customSizes || '100vw',
    };
  }
  if (src === '/sri2.webp') {
    return {
      src: '/sri2-1280w.webp',
      srcSet: '/sri2-640w.webp 640w, /sri2-1280w.webp 1280w, /sri2.webp 2171w',
      sizes: customSizes || '100vw',
    };
  }
  if (src === '/printing1.webp') {
    return {
      src: '/printing1-640w.webp',
      srcSet: '/printing1-640w.webp 640w, /printing1-1024w.webp 1024w, /printing1.webp 1600w',
      sizes: customSizes || '(max-width: 1024px) 100vw, 50vw',
    };
  }
  if (src === '/blog1.webp') {
    return {
      src: '/blog1-640w.webp',
      srcSet: '/blog1-640w.webp 640w, /blog1.webp 1200w',
      sizes: customSizes || '(max-width: 768px) 100vw, 480px',
    };
  }
  if (src === '/blog2.webp') {
    return {
      src: '/blog2-640w.webp',
      srcSet: '/blog2-640w.webp 640w, /blog2.webp 1200w',
      sizes: customSizes || '(max-width: 768px) 100vw, 480px',
    };
  }

  // 3. Local video posters (.jpg -> lightweight 360w .webp)
  const posterMatch = src.match(/^\/videos\/(look_[1-8]_poster)\.jpg$/i);
  if (posterMatch) {
    return {
      src: `/videos/${posterMatch[1]}.webp`,
    };
  }

  // 4. Local slides used as collection thumbnails
  const slideSrcSet = getSlideWebpSrcSet(src, false);
  if (slideSrcSet) {
    const base = src.replace(/\.(jpg|jpeg|png|webp)$/i, '');
    return {
      src: `${base}-768w.webp`,
      srcSet: slideSrcSet,
      sizes: customSizes || '(max-width: 640px) 50vw, 280px',
    };
  }

  return { src, sizes: customSizes };
}

/**
 * Global coordinator ensuring only ONE video plays at a time across the entire page.
 */
let activePlayingVideo: HTMLVideoElement | null = null;

export function claimActiveVideo(video: HTMLVideoElement | null): void {
  if (!video) return;
  if (activePlayingVideo && activePlayingVideo !== video && !activePlayingVideo.paused) {
    try {
      activePlayingVideo.pause();
    } catch {
      // ignore if detached
    }
  }
  activePlayingVideo = video;
}

export function releaseActiveVideo(video: HTMLVideoElement | null): void {
  if (video && activePlayingVideo === video) {
    activePlayingVideo = null;
  }
}
