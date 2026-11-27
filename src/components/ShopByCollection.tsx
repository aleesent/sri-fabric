import React, { useState, useEffect, useRef, useCallback } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Fabric } from '../types/index.ts';
import { LazyImage } from './LazyImage.tsx';

export interface CollectionCardItem {
  id: string;
  name: string;
  link: string;
  slug?: string;
  imageUrl: string;
  subtitle: string;
  tag?: string;
}

export const FALLBACK_COLLECTION_ITEMS: CollectionCardItem[] = [
  {
    id: 'dresses',
    name: 'DRESSES',
    link: '/dresses',
    imageUrl: '/slides/hero-kurti-2.jpg',
    subtitle: 'Luxury Ethnic Ensembles',
    tag: 'Collection',
  },
  {
    id: 'sarees',
    name: 'SAREES',
    link: '/sarees',
    imageUrl: '/slides/hero-sarees-7.jpg',
    subtitle: 'Royal Banarasi & Zari Weaves',
    tag: 'Collection',
  },
  {
    id: 'top-dupatta',
    name: 'TOP + DUPATTA',
    link: '/top-dupatta',
    imageUrl: '/slides/hero-kurti-home.jpg',
    subtitle: 'Artisanal Printed Suit Lengths',
    tag: 'Collection',
  },
  {
    id: 'fabrics',
    name: 'FABRICS',
    link: '/fabrics',
    imageUrl: '/slides/hero-fabrics-home.jpg',
    subtitle: 'Direct Mill Silk Yardages',
    tag: 'Collection',
  },
];

interface ShopByCollectionProps {
  onNavigate: (path: string) => void;
  onViewFabric?: (slug: string) => void;
  products?: Fabric[];
}

export const ShopByCollection: React.FC<ShopByCollectionProps> = ({
  onNavigate,
  onViewFabric,
  products = [],
}) => {
  const sectionRef = useRef<HTMLElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const cachedStepWidthRef = useRef<number>(240);
  const cachedSingleSetWidthRef = useRef<number>(0);

  const [isHovered, setIsHovered] = useState(false);
  const [isInView, setIsInView] = useState(false);
  const isUserInteractingRef = useRef(false);
  const userInteractionTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [randomItems, setRandomItems] = useState<CollectionCardItem[]>(FALLBACK_COLLECTION_ITEMS);

  // Helper to randomize and transform products into collection cards
  const selectRandomProducts = useCallback((fabricList: Fabric[]) => {
    if (!Array.isArray(fabricList) || fabricList.length === 0) {
      return FALLBACK_COLLECTION_ITEMS;
    }

    const shuffled = [...fabricList].sort(() => 0.5 - Math.random());
    const selected = shuffled.slice(0, 8);

    return selected.map((fabric) => ({
      id: `fabric-${fabric.id}`,
      name: fabric.name,
      link: `/fabrics/${fabric.slug}`,
      slug: fabric.slug,
      imageUrl: fabric.primaryImageUrl || '/slides/hero-fabrics-home.jpg',
      subtitle: fabric.fabricType || 'Direct Mill Weave',
      tag: fabric.designId || fabric.fabricType || 'Bespoke Weave',
    }));
  }, []);

  // Update items when products prop updates, or fetch from API if not provided
  useEffect(() => {
    if (products && products.length > 0) {
      setRandomItems(selectRandomProducts(products));
      return;
    }

    let isMounted = true;
    fetch('/api/fabrics')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (isMounted && Array.isArray(data) && data.length > 0) {
          setRandomItems(selectRandomProducts(data));
        }
      })
      .catch(() => {});

    return () => {
      isMounted = false;
    };
  }, [products, selectRandomProducts]);

  // Duplicate items twice for seamless infinite scrolling
  const carouselCards = [...randomItems, ...randomItems];

  // Observe visibility to pause auto-scroll timer when section is off-screen
  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setIsInView(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => setIsInView(entries[0]?.isIntersecting ?? false),
      { rootMargin: '100px 0px', threshold: 0.05 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Cache card step width & track width via ResizeObserver (eliminates getComputedStyle/offsetWidth forced reflows)
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;

    const measure = () => {
      const firstCard = el.querySelector('[data-category-card]') as HTMLElement | null;
      if (firstCard) {
        const gap = window.innerWidth >= 640 ? 18 : 10;
        cachedStepWidthRef.current = firstCard.offsetWidth + gap;
      }
      cachedSingleSetWidthRef.current = el.scrollWidth / 2;
    };

    measure();

    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(measure);
      ro.observe(el);
      return () => ro.disconnect();
    }
  }, [randomItems]);

  // Seamless infinite loop boundary check using cached width
  const checkInfiniteBoundary = useCallback(() => {
    const el = scrollRef.current;
    const singleSetWidth = cachedSingleSetWidthRef.current;
    if (!el || singleSetWidth <= 0) return;

    if (el.scrollLeft >= singleSetWidth) {
      el.scrollLeft -= singleSetWidth;
    } else if (el.scrollLeft <= 0 && isUserInteractingRef.current) {
      el.scrollLeft += singleSetWidth;
    }
  }, []);

  // Auto-advance interval — runs ONLY while section is visible and not hovered
  useEffect(() => {
    if (!isInView || isHovered) return;
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    const interval = setInterval(() => {
      const el = scrollRef.current;
      if (!el || isUserInteractingRef.current || document.visibilityState !== 'visible') return;
      el.scrollBy({ left: cachedStepWidthRef.current, behavior: 'smooth' });
    }, 3200);

    return () => clearInterval(interval);
  }, [isInView, isHovered]);

  const handleScroll = () => {
    checkInfiniteBoundary();
    isUserInteractingRef.current = true;
    if (userInteractionTimeoutRef.current) clearTimeout(userInteractionTimeoutRef.current);
    userInteractionTimeoutRef.current = setTimeout(() => {
      isUserInteractingRef.current = false;
    }, 800);
  };

  const handlePrev = (e: React.MouseEvent) => {
    e.stopPropagation();
    scrollRef.current?.scrollBy({ left: -cachedStepWidthRef.current, behavior: 'smooth' });
  };

  const handleNext = (e: React.MouseEvent) => {
    e.stopPropagation();
    scrollRef.current?.scrollBy({ left: cachedStepWidthRef.current, behavior: 'smooth' });
  };

  const handleItemClick = (item: CollectionCardItem) => {
    if (item.slug && onViewFabric) {
      onViewFabric(item.slug);
    } else {
      onNavigate(item.link);
    }
  };

  return (
    <section
      ref={sectionRef}
      aria-label="Shop by collection"
      className="bg-[#FAF7F2] py-10 sm:py-14 w-full overflow-hidden relative select-none border-b border-stone-200"
    >
      {/* Centered Section Header */}
      <div className="max-w-4xl mx-auto text-center mb-7 sm:mb-9 px-4">
        <h2 className="font-serif text-3xl sm:text-4xl lg:text-[42px] font-bold text-[#4a1122] tracking-tight leading-tight">
          Shop by collection
        </h2>
        <p className="mt-2 text-xs sm:text-sm text-stone-600 font-normal tracking-wide max-w-xl mx-auto">
          Explore our curated ranges of fine silks, artisanal weaves, and luxury ethnic ensembles.
        </p>
      </div>

      {/* Full-Width Flexible Carousel Container */}
      <div
        className="relative w-full"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        onTouchStart={() => setIsHovered(true)}
        onTouchEnd={() => {
          setTimeout(() => setIsHovered(false), 2000);
        }}
      >
        {/* Circular Previous Arrow Control (44x44px touch target) */}
        <button
          type="button"
          onClick={handlePrev}
          aria-label="Previous collection"
          className="absolute left-2 sm:left-4 lg:left-6 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/95 hover:bg-white text-stone-800 border border-stone-300/80 shadow-md hover:shadow-xl flex items-center justify-center transition-transform cursor-pointer z-30 backdrop-blur-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4a1122] hover:scale-105 active:scale-95"
        >
          <ChevronLeft className="w-5 h-5 sm:w-6 sm:h-6 text-stone-800" />
        </button>

        {/* Circular Next Arrow Control (44x44px touch target) */}
        <button
          type="button"
          onClick={handleNext}
          aria-label="Next collection"
          className="absolute right-2 sm:right-4 lg:right-6 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/95 hover:bg-white text-stone-800 border border-stone-300/80 shadow-md hover:shadow-xl flex items-center justify-center transition-transform cursor-pointer z-30 backdrop-blur-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4a1122] hover:scale-105 active:scale-95"
        >
          <ChevronRight className="w-5 h-5 sm:w-6 sm:h-6 text-stone-800" />
        </button>

        {/* Full-Width Flexible Infinite Track */}
        <div
          ref={scrollRef}
          onScroll={handleScroll}
          className="flex gap-2.5 sm:gap-4.5 overflow-x-auto scrollbar-none py-3 px-3 sm:px-6 lg:px-10 touch-pan-x w-full"
          style={{ WebkitOverflowScrolling: 'touch' }}
        >
          {carouselCards.map((item, idx) => {
            const uniqueKey = `${item.id}-${idx}`;
            const isDuplicate = idx >= randomItems.length;
            return (
              <div
                key={uniqueKey}
                data-category-card
                role="button"
                tabIndex={isDuplicate ? -1 : 0}
                aria-hidden={isDuplicate || undefined}
                aria-label={isDuplicate ? undefined : `View ${item.name}`}
                onClick={() => handleItemClick(item)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleItemClick(item);
                  }
                }}
                className="group relative cursor-pointer shrink-0 rounded-lg sm:rounded-2xl overflow-hidden shadow-md hover:shadow-2xl transition-colors duration-300 border border-stone-300/60 hover:border-[#dfb15b] w-[calc((100vw-34px)/2)] sm:w-[200px] lg:w-[230px] xl:w-[250px] aspect-[9/16] select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-[#dfb15b]"
              >
                <div className="absolute inset-0 w-full h-full bg-[#24060d] overflow-hidden">
                  <LazyImage
                    src={item.imageUrl}
                    alt={item.name}
                    fallbackSrc="/slides/hero-fabrics-home.jpg"
                    width={250}
                    height={444}
                    sizes="(max-width: 640px) 48vw, 250px"
                    className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-700 ease-out"
                    containerClassName="w-full h-full"
                  />
                </div>

                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent pointer-events-none" />

                <div className="absolute bottom-3.5 sm:bottom-5 inset-x-0 px-3 sm:px-4 text-center pointer-events-none">
                  {item.subtitle && (
                    <span className="block text-[10px] sm:text-[11px] font-medium tracking-widest text-[#dfb15b] uppercase mb-1 truncate drop-shadow-sm">
                      {item.subtitle}
                    </span>
                  )}
                  <h3 className="font-serif font-bold text-sm sm:text-base lg:text-lg text-white tracking-wider uppercase drop-shadow-md line-clamp-2 leading-snug">
                    {item.name}
                  </h3>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
