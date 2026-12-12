import React, { useState, useEffect, useCallback, useRef } from 'react';
import { HeroSlide } from '../types/index.ts';
import { getSlideWebpSrcSet } from '../utils/mediaOptimization.ts';

interface HeroSliderProps {
  targetPage: 'home' | 'fabrics' | 'sarees' | 'kurti-set';
  autoPlayDelay?: number;
  onNavigate?: (path: string) => void;
  onRequestEnquiry?: (fabricName?: string) => void;
  onScrollToContent?: () => void;
  variant?: 'screen-fit' | 'full' | 'compact';
}

const FALLBACK_SLIDES: Record<string, HeroSlide[]> = {
  fabrics: [
    {
      id: 5,
      kicker: 'DIRECT MILL TEXTILE SOURCING',
      heading: 'WHOLESALE LUXURY FABRIC YARDAGES',
      subheading: 'Supplying pure mulberry silks, organic muslins, fluid chinons and georgettes directly to couturiers and garment manufacturers.',
      description: 'Verified OEKO-TEX certified reactive dyes, continuous yardage consistency, and custom GSM finishing.',
      buttonText1: 'BROWSE ALL WEAVES',
      buttonLink1: '/fabrics',
      buttonText2: 'REQUEST SAMPLE SWATCH',
      buttonLink2: '/enquiry',
      imageUrl: '/slides/hero-collection-desktop.jpg',
      mobileImageUrl: '/slides/hero-collection-mobile.jpg',
      targetPage: 'fabrics',
      sortOrder: 1,
      isActive: true,
    },
    {
      id: 102,
      kicker: 'PRECISION WEAVING & FINISHING',
      heading: 'PURE EMBROIDERED & DYED BASE FABRICS',
      subheading: 'Over 14 premium weave varieties engineered for optimal drape, tensile warp strength, and zero pilling.',
      description: 'Minimum order quantities starting at just 50 metres per shade with bespoke laboratory dip approvals in 72 hours.',
      buttonText1: 'VIEW SPECIFICATIONS',
      buttonLink1: '/fabrics',
      buttonText2: 'REQUEST AN ENQUIRY',
      buttonLink2: '/enquiry',
      imageUrl: '/slides/hero-fabrics-2.jpg',
      mobileImageUrl: '/slides/hero-fabrics-2.jpg',
      targetPage: 'fabrics',
      sortOrder: 2,
      isActive: true,
    },
  ],
  sarees: [
    {
      id: 7,
      kicker: 'HERITAGE WEAVES & BRIDAL COUTURE',
      heading: 'REGAL DOLA SILK & KATAN SAREES',
      subheading: 'Opulent zari kadwa borders, featherlight tissue drapes, and heritage motifs crafted for bridal & festive royalty.',
      description: 'Fine filament warps with authentic gold and silver metallic zari brocading for timeless bridal heirloom collections.',
      buttonText1: 'EXPLORE SAREE FABRICS',
      buttonLink1: '/sarees',
      buttonText2: 'REQUEST SAMPLE SWATCH',
      buttonLink2: '/enquiry',
      imageUrl: '/slides/hero-sarees-7.jpg',
      mobileImageUrl: '/slides/hero-mobile-7.jpg',
      targetPage: 'sarees',
      sortOrder: 1,
      isActive: true,
    },
    {
      id: 202,
      kicker: 'CONTEMPORARY DRAPES',
      heading: 'ORGANZA & MULMUL SAREE TEXTILES',
      subheading: 'Translucent glass organzas, whisper-soft mul cottons, and high-twist georgettes designed for modern saree silhouettes.',
      description: 'Breathable, lightweight falls with crisp pleating resilience and digital floral print compatibility.',
      buttonText1: 'VIEW SAREE WEAVES',
      buttonLink1: '/sarees',
      buttonText2: 'REQUEST AN ENQUIRY',
      buttonLink2: '/enquiry',
      imageUrl: '/slides/hero-sarees-2.jpg',
      mobileImageUrl: '/slides/hero-sarees-2.jpg',
      targetPage: 'sarees',
      sortOrder: 2,
      isActive: true,
    },
  ],
  'kurti-set': [
    {
      id: 21,
      kicker: 'ETHNIC CO-ORDS & SUIT LENGTHS',
      heading: 'ORGANIC MUSLIN & COTTON KURTI SETS',
      subheading: 'Butter-soft combed cotton, featherlight muslin, and breathable natural blends engineered for premium designer kurti sets.',
      description: 'Pre-shrunk, skin-friendly textiles with high colorfastness and luxurious hand-feel for 2-piece and 3-piece ensembles.',
      buttonText1: 'EXPLORE KURTI FABRICS',
      buttonLink1: '/kurti-set',
      buttonText2: 'REQUEST SAMPLE SWATCH',
      buttonLink2: '/enquiry',
      imageUrl: '/slides/hero-desktop-21.jpg',
      mobileImageUrl: '/slides/hero-mobile-21.jpg',
      targetPage: 'kurti-set',
      sortOrder: 1,
      isActive: true,
    },
    {
      id: 302,
      kicker: 'FESTIVE SILHOUETTES & ANARKALIS',
      heading: 'ROYAL CHINON & VISCOSE ENSEMBLES',
      subheading: 'Fluid, lustrous drapery with graceful twirl and shimmer — tailored for embroidered kurtis, palazzos, and dupattas.',
      description: 'Engineered specifically for heavy thread embroidery, mirror embellishment, and luxury pret labels.',
      buttonText1: 'VIEW ENSEMBLE FABRICS',
      buttonLink1: '/kurti-set',
      buttonText2: 'REQUEST AN ENQUIRY',
      buttonLink2: '/enquiry',
      imageUrl: '/slides/hero-kurti-2.jpg',
      mobileImageUrl: '/slides/hero-kurti-2.jpg',
      targetPage: 'kurti-set',
      sortOrder: 2,
      isActive: true,
    },
  ],
  home: [
    {
      id: 5,
      kicker: 'DIRECT MILL TEXTILE SOURCING',
      heading: 'WHOLESALE LUXURY FABRIC YARDAGES',
      subheading: 'Supplying pure mulberry silks, organic muslins, fluid chinons and georgettes directly to couturiers and garment manufacturers.',
      description: 'Verified OEKO-TEX certified reactive dyes, continuous yardage consistency, and custom GSM finishing.',
      buttonText1: 'BROWSE ALL WEAVES',
      buttonLink1: '/fabrics',
      buttonText2: 'REQUEST SAMPLE SWATCH',
      buttonLink2: '/enquiry',
      imageUrl: '/slides/hero-collection-desktop.jpg',
      mobileImageUrl: '/slides/hero-collection-mobile.jpg',
      targetPage: 'fabrics',
      sortOrder: 2,
      isActive: true,
    },
    {
      id: 7,
      kicker: 'HERITAGE WEAVES & BRIDAL COUTURE',
      heading: 'REGAL DOLA SILK & KATAN SAREES',
      subheading: 'Opulent zari kadwa borders, featherlight tissue drapes, and heritage motifs crafted for bridal & festive royalty.',
      description: 'Fine filament warps with authentic gold and silver metallic zari brocading for timeless bridal heirloom collections.',
      buttonText1: 'EXPLORE SAREE FABRICS',
      buttonLink1: '/sarees',
      buttonText2: 'REQUEST SAMPLE SWATCH',
      buttonLink2: '/enquiry',
      imageUrl: '/slides/hero-sarees-7.jpg',
      mobileImageUrl: '/slides/hero-mobile-7.jpg',
      targetPage: 'sarees',
      sortOrder: 3,
      isActive: true,
    },
    {
      id: 20,
      kicker: 'PREMIUM TEXTILES',
      heading: 'FABRICS FOR A BRIGHTER TOMORROW',
      subheading: 'Exceptional quality, timeless designs and premium fabrics for every occasion.',
      description: 'Partnering with couture designers, global fashion houses, and garment manufacturers worldwide.',
      buttonText1: 'EXPLORE COLLECTIONS',
      buttonLink1: '/fabrics',
      buttonText2: 'REQUEST AN ENQUIRY',
      buttonLink2: '/enquiry',
      imageUrl: '/slides/hero-festive-desktop.jpg',
      mobileImageUrl: '/slides/hero-festive-mobile.jpg',
      targetPage: 'home',
      sortOrder: 3,
      isActive: true,
    },
    {
      id: 21,
      kicker: 'ETHNIC CO-ORDS & SUIT LENGTHS',
      heading: 'FABRICS FOR A BRIGHTER TOMORROW',
      subheading: 'Supplying pure mulberry silks, organic muslins, fluid chinons and georgettes directly to couturiers.',
      description: 'Pre-shrunk, skin-friendly textiles with high colorfastness and luxurious hand-feel.',
      buttonText1: 'EXPLORE COLLECTIONS',
      buttonLink1: '/fabrics',
      buttonText2: 'REQUEST SAMPLE SWATCH',
      buttonLink2: '/enquiry',
      imageUrl: '/slides/hero-desktop-21.jpg',
      mobileImageUrl: '/slides/hero-mobile-21.jpg',
      targetPage: 'kurti-set',
      sortOrder: 4,
      isActive: true,
    },
  ],
};

// Global memory cache to eliminate repeated network fetches across page transitions
const slidesCache: Record<string, HeroSlide[]> = {};

/**
 * Single <picture> art-direction renderer: ensures mobile browsers ONLY fetch the mobile WebP image
 * and desktop browsers ONLY fetch the desktop WebP image (eliminates duplicate downloads & accelerates LCP).
 */
const SlideImageRenderer: React.FC<{
  slide: HeroSlide;
  isPriority: boolean;
}> = ({ slide, isPriority }) => {
  const defaultFallback =
    slide.targetPage === 'kurti-set'
      ? '/slides/hero-kurti-home.jpg'
      : slide.targetPage === 'sarees'
      ? '/slides/hero-sarees-7.jpg'
      : '/slides/hero-collection-desktop.jpg';

  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [slide.imageUrl, slide.mobileImageUrl]);

  const mobileSrc = imgError ? defaultFallback : (slide.mobileImageUrl || slide.imageUrl || defaultFallback);
  const desktopSrc = imgError ? defaultFallback : (slide.imageUrl || slide.mobileImageUrl || defaultFallback);

  const mobileWebpSrcSet = !imgError ? getSlideWebpSrcSet(mobileSrc, true) : undefined;
  const desktopWebpSrcSet = !imgError ? getSlideWebpSrcSet(desktopSrc, false) : undefined;

  return (
    <picture className="block w-full h-full">
      {mobileWebpSrcSet && (
        <source
          media="(max-width: 767px)"
          srcSet={mobileWebpSrcSet}
          sizes="100vw"
          type="image/webp"
        />
      )}
      <source media="(max-width: 767px)" srcSet={mobileSrc} />
      {desktopWebpSrcSet && (
        <source
          media="(min-width: 768px)"
          srcSet={desktopWebpSrcSet}
          sizes="100vw"
          type="image/webp"
        />
      )}
      <img
        src={desktopSrc}
        alt={slide.heading || 'SRI FABRIC Wholesale Sarees and Luxury Textiles'}
        className="w-full h-full object-cover object-top lg:object-fill"
        loading={isPriority ? 'eager' : 'lazy'}
        fetchPriority={isPriority ? 'high' : 'auto'}
        decoding={isPriority ? 'sync' : 'async'}
        width={1920}
        height={845}
        onError={() => {
          if (!imgError) setImgError(true);
        }}
      />
    </picture>
  );
};

export const HeroSlider: React.FC<HeroSliderProps> = ({
  targetPage,
  autoPlayDelay = 2000,
  onNavigate,
  onScrollToContent,
  variant = 'screen-fit',
}) => {
  // Initialize with cached slides or instant fallback so the LCP slide paints immediately
  const [slides, setSlides] = useState<HeroSlide[]>(() => {
    const cached = slidesCache[targetPage];
    return cached && cached.length > 0 ? cached : FALLBACK_SLIDES[targetPage] || FALLBACK_SLIDES.home;
  });
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isHovered, setIsHovered] = useState(false);

  // Touch tracking refs to accurately differentiate swipes from clicks
  const touchStartXRef = useRef<number | null>(null);
  const touchStartYRef = useRef<number | null>(null);
  const isSwipeRef = useRef(false);

  // Keep track of current slides JSON to prevent unnecessary re-renders
  const currentJsonRef = useRef<string>(JSON.stringify(slides));

  // Fetch dynamic hero slides with stale-while-revalidate and change detection
  const fetchSlides = useCallback(
    (forceFresh = false) => {
      const url = `/api/hero-slides?page=${encodeURIComponent(targetPage)}${forceFresh ? `&_t=${Date.now()}` : ''}`;
      fetch(url)
        .then(async (res) => {
          if (!res.ok) return null;
          const contentType = res.headers.get('content-type') || '';
          if (!contentType.includes('application/json')) return null;
          return res.json();
        })
        .then((data) => {
          if (Array.isArray(data) && data.length > 0) {
            const newJson = JSON.stringify(data);
            if (newJson !== currentJsonRef.current) {
              currentJsonRef.current = newJson;
              slidesCache[targetPage] = data;
              setSlides(data);
            }
          } else {
            const fallback = FALLBACK_SLIDES[targetPage] || FALLBACK_SLIDES.home;
            const fallbackJson = JSON.stringify(fallback);
            if (fallbackJson !== currentJsonRef.current) {
              currentJsonRef.current = fallbackJson;
              slidesCache[targetPage] = fallback;
              setSlides(fallback);
            }
          }
        })
        .catch(() => {
          // Silently retain instant fallback
        });
    },
    [targetPage]
  );

  // Initial load + non-blocking background revalidate
  useEffect(() => {
    if (slidesCache[targetPage] && slidesCache[targetPage].length > 0) {
      setSlides(slidesCache[targetPage]);
      currentJsonRef.current = JSON.stringify(slidesCache[targetPage]);
    }
    fetchSlides(false);
  }, [targetPage, fetchSlides]);

  // Real-time synchronization via events (no wasteful 15s polling interval)
  useEffect(() => {
    const handleInstantUpdate = () => {
      delete slidesCache[targetPage];
      fetchSlides(true);
    };

    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'sri_slides_updated') {
        delete slidesCache[targetPage];
        fetchSlides(true);
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        fetchSlides(false);
      }
    };

    window.addEventListener('hero-slides-updated', handleInstantUpdate);
    window.addEventListener('storage', handleStorageChange);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.removeEventListener('hero-slides-updated', handleInstantUpdate);
      window.removeEventListener('storage', handleStorageChange);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [targetPage, fetchSlides]);

  // Keep currentSlide in bounds whenever the slides array updates or targetPage changes
  useEffect(() => {
    setCurrentSlide((prev) => (prev >= slides.length ? 0 : prev));
  }, [slides.length, targetPage]);

  // Automatic rotation paused on hover or reduced motion
  useEffect(() => {
    if (slides.length <= 1 || isHovered) return;
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    const timer = setTimeout(() => {
      if (document.visibilityState === 'visible') {
        setCurrentSlide((prev) => (prev + 1) % slides.length);
      }
    }, autoPlayDelay);
    return () => clearTimeout(timer);
  }, [currentSlide, slides.length, autoPlayDelay, isHovered]);

  const activeSlide = slides[currentSlide] || slides[0];

  // Click on the hero slide redirects directly to that particular page section
  const handleSlideClick = () => {
    if (targetPage === 'home') {
      const dest =
        activeSlide.buttonLink1 ||
        (activeSlide.targetPage && activeSlide.targetPage !== 'home' ? `/${activeSlide.targetPage}` : null) ||
        (activeSlide.sortOrder === 1
          ? '/fabrics'
          : activeSlide.sortOrder === 2
          ? '/sarees'
          : activeSlide.sortOrder === 3
          ? '/kurti-set'
          : '/fabrics');

      if (dest) {
        if (dest.startsWith('#')) {
          document.querySelector(dest)?.scrollIntoView({ behavior: 'smooth' });
        } else if (onNavigate) {
          onNavigate(dest);
        }
      }
    } else {
      if (onScrollToContent) {
        onScrollToContent();
      } else {
        const el =
          document.getElementById('catalogue-filter-bar') ||
          document.getElementById('catalogue-content');
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        } else if (onNavigate && activeSlide.buttonLink1) {
          onNavigate(activeSlide.buttonLink1);
        }
      }
    }
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    setIsHovered(true);
    touchStartXRef.current = e.targetTouches[0].clientX;
    touchStartYRef.current = e.targetTouches[0].clientY;
    isSwipeRef.current = false;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (touchStartXRef.current === null || touchStartYRef.current === null) return;
    const diffX = Math.abs(e.targetTouches[0].clientX - touchStartXRef.current);
    const diffY = Math.abs(e.targetTouches[0].clientY - touchStartYRef.current);
    if (diffX > 10 || diffY > 10) {
      isSwipeRef.current = true;
    }
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    setIsHovered(false);
    if (touchStartXRef.current === null) return;
    const touchEndX = e.changedTouches[0].clientX;
    const diffX = touchStartXRef.current - touchEndX;
    touchStartXRef.current = null;
    touchStartYRef.current = null;

    if (Math.abs(diffX) > 40 && slides.length > 1) {
      if (diffX > 0) {
        setCurrentSlide((prev) => (prev + 1) % slides.length);
      } else {
        setCurrentSlide((prev) => (prev - 1 + slides.length) % slides.length);
      }
    }
  };

  const handleClick = () => {
    if (isSwipeRef.current) {
      isSwipeRef.current = false;
      return;
    }
    handleSlideClick();
  };

  const heightClasses =
    variant === 'compact'
      ? 'w-full aspect-[9/16] max-h-[680px] md:max-h-[580px] md:aspect-[1920/835] lg:aspect-auto lg:h-[clamp(420px,calc(75vh-120px),45vw)]'
      : 'w-full aspect-[9/16] max-h-[820px] md:max-h-none md:aspect-[1920/835] lg:aspect-auto lg:h-[clamp(480px,calc(100vh-150px),50vw)]';

  const prevSlideIdx = currentSlide > 0 ? currentSlide - 1 : -1;
  const nextSlideIdx = slides.length > 1 ? (currentSlide + 1) % slides.length : -1;

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Featured Collections"
      className={`relative ${heightClasses} bg-[#1a050b] text-[#f7eedf] flex items-center overflow-hidden border-b border-[#dfb15b]/20 select-none group`}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {/* Background Images: mount slide 0 + active + next (plus outgoing slide during crossfade) */}
      <div className="absolute inset-0 z-0">
        {slides.map((slide, idx) => {
          const isCurrent = idx === currentSlide;
          const shouldMount = idx === 0 || isCurrent || idx === nextSlideIdx || idx === prevSlideIdx;
          if (!shouldMount) return null;

          return (
            <div
              key={slide.id || idx}
              aria-hidden={!isCurrent}
              className={`absolute inset-0 transition-opacity duration-500 ease-in-out ${
                isCurrent ? 'opacity-100' : 'opacity-0 pointer-events-none'
              }`}
            >
              {slide.imageUrl || slide.mobileImageUrl ? (
                <SlideImageRenderer slide={slide} isPriority={idx === 0} />
              ) : (
                <div className="w-full h-full bg-gradient-to-r from-[#24060d] via-[#3a0b16] to-[#120306]" />
              )}
            </div>
          );
        })}
      </div>

      {/* Sibling interactive overlay button (avoids nesting slide indicator buttons inside a clickable parent) */}
      <button
        type="button"
        onClick={handleClick}
        aria-label={`Explore ${activeSlide?.heading || 'featured collection'}`}
        className="absolute inset-0 z-10 w-full h-full bg-transparent cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#dfb15b] focus-visible:ring-inset"
      />

      {/* Subtle Slide Indicators at bottom center with 44x44px accessible touch targets */}
      {slides.length > 1 && (
        <div
          role="group"
          aria-label="Slide pagination"
          className="absolute bottom-1 sm:bottom-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-0.5 pointer-events-auto"
        >
          {slides.map((_, idx) => {
            const isActive = idx === currentSlide;
            return (
              <button
                key={idx}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setCurrentSlide(idx);
                }}
                aria-label={`Go to slide ${idx + 1} of ${slides.length}`}
                aria-current={isActive ? 'true' : undefined}
                className="min-w-[44px] min-h-[44px] flex items-center justify-center cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#dfb15b] rounded-full"
              >
                <span
                  aria-hidden="true"
                  className={`block h-2 rounded-full transition-colors duration-300 ${
                    isActive
                      ? 'w-7 sm:w-9 bg-[#dfb15b] shadow-md shadow-black/60'
                      : 'w-2 sm:w-2.5 bg-white/60 hover:bg-white/90'
                  }`}
                />
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
};
