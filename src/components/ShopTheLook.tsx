import React, { useState, useEffect, useRef, useCallback } from 'react';
import { ShopTheLookItem } from '../types/index.ts';
import { DEFAULT_SHOP_THE_LOOK_ITEMS } from '../data/shopTheLook.ts';
import {
  getResponsiveImageConfig,
  resolveShopLookMedia,
} from '../utils/mediaOptimization.ts';

interface ShopTheLookProps {
  onNavigate?: (path: string) => void;
  onRequestEnquiry?: (fabricName?: string) => void;
}

interface ReelCardProps {
  item: ShopTheLookItem;
  onClick: () => void;
  isSectionNearView: boolean;
  isSectionInView: boolean;
  scrollContainerRef: React.RefObject<HTMLDivElement | null>;
}

const isImage = (url?: string) => {
  if (!url) return false;
  return !url.endsWith('.mp4') && !url.includes('.mp4') && !url.includes('/video/');
};

const ReelCard: React.FC<ReelCardProps> = ({
  item,
  onClick,
  isSectionNearView,
  isSectionInView,
  scrollContainerRef,
}) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const resolved = resolveShopLookMedia(item.videoUrl, item.posterUrl);
  const [activeSrc, setActiveSrc] = useState(resolved.videoUrl);
  const [videoError, setVideoError] = useState(false);
  const [videoLoaded, setVideoLoaded] = useState(false);
  const [isCardHorizontallyVisible, setIsCardHorizontallyVisible] = useState(true);
  const [hasEnteredNearView, setHasEnteredNearView] = useState(false);

  const rawPoster = isImage(resolved.posterUrl)
    ? resolved.posterUrl
    : isImage(item.posterUrl)
    ? item.posterUrl
    : undefined;
  const posterImage = rawPoster ? getResponsiveImageConfig(rawPoster).src || rawPoster : undefined;

  useEffect(() => {
    setActiveSrc(resolved.videoUrl);
    setVideoError(false);
    setVideoLoaded(false);
  }, [resolved.videoUrl]);

  // Observe horizontal visibility inside the marquee container with a generous 320px buffer
  // so every visible card + the upcoming cards glide in already playing, while far off-screen cards pause.
  useEffect(() => {
    const cardEl = cardRef.current;
    const rootEl = scrollContainerRef.current;
    if (!cardEl || typeof IntersectionObserver === 'undefined') {
      setIsCardHorizontallyVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const [entry] = entries;
        setIsCardHorizontallyVisible(entry.isIntersecting);
      },
      {
        root: rootEl || null,
        rootMargin: '0px 320px 0px 320px',
        threshold: 0.01,
      }
    );

    observer.observe(cardEl);
    return () => observer.disconnect();
  }, [scrollContainerRef]);

  const shouldMountVideo = hasEnteredNearView || (isSectionNearView && isCardHorizontallyVisible);
  const shouldPlay = isSectionInView && isCardHorizontallyVisible && !videoError;

  useEffect(() => {
    if (isSectionNearView && isCardHorizontallyVisible && !hasEnteredNearView) {
      setHasEnteredNearView(true);
    }
  }, [isSectionNearView, isCardHorizontallyVisible, hasEnteredNearView]);

  const attemptPlay = useCallback(() => {
    const video = videoRef.current;
    if (!video || videoError) return;
    video.muted = true;
    video.defaultMuted = true;
    video.playsInline = true;
    if (video.paused) {
      const playPromise = video.play();
      if (playPromise !== undefined) {
        playPromise.catch(() => {
          video.muted = true;
          video.play().catch(() => {});
        });
      }
    }
  }, [videoError]);

  // Play all visible cards continuously; pause off-screen cards cleanly to prevent CPU/GPU lag
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    if (shouldPlay) {
      attemptPlay();
    } else if (!video.paused) {
      video.pause();
    }
  }, [shouldPlay, attemptPlay]);

  // Resume playback automatically after tab switch or first user gesture on strict mobile browsers
  useEffect(() => {
    if (!shouldPlay) return;
    const handleResume = () => {
      if (document.visibilityState === 'visible') {
        attemptPlay();
      }
    };

    document.addEventListener('visibilitychange', handleResume);
    window.addEventListener('touchstart', handleResume, { once: true, passive: true });
    window.addEventListener('pointerdown', handleResume, { once: true, passive: true });

    return () => {
      document.removeEventListener('visibilitychange', handleResume);
      window.removeEventListener('touchstart', handleResume);
      window.removeEventListener('pointerdown', handleResume);
    };
  }, [shouldPlay, attemptPlay]);

  const handleVideoError = () => {
    if (resolved.fallbackVideoUrl && activeSrc !== resolved.fallbackVideoUrl) {
      setActiveSrc(resolved.fallbackVideoUrl);
      setVideoLoaded(false);
    } else {
      setVideoError(true);
    }
  };

  return (
    <div
      ref={cardRef}
      role="button"
      tabIndex={0}
      aria-label={`Explore ${item.title} saree collection`}
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick();
        }
      }}
      className="relative shrink-0 w-[215px] sm:w-[235px] md:w-[250px] aspect-[9/16] rounded-[16px] sm:rounded-[18px] overflow-hidden bg-[#1f0910] shadow-2xl cursor-pointer group transition-transform duration-300 hover:scale-[1.02] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#dfb15b]"
      style={{ userSelect: 'none', contain: 'layout style paint' }}
    >
      {/* Background Lightweight WebP Poster Image (shown instantly while video loads or on error) */}
      {posterImage && (
        <img
          src={posterImage}
          alt={item.title}
          width={250}
          height={444}
          className={`absolute inset-0 w-full h-full object-cover rounded-[16px] sm:rounded-[18px] pointer-events-none transition-opacity duration-300 ${
            videoLoaded && !videoError ? 'opacity-0' : 'opacity-100'
          }`}
          loading="lazy"
          decoding="async"
        />
      )}

      {/* Lightweight faststart MP4 mounted once near viewport, continuously playing while visible */}
      {shouldMountVideo && !videoError && (
        <video
          ref={videoRef}
          src={activeSrc}
          poster={posterImage}
          autoPlay
          muted
          loop
          playsInline
          disablePictureInPicture
          disableRemotePlayback
          preload={shouldPlay ? 'auto' : 'metadata'}
          onLoadedData={() => {
            setVideoLoaded(true);
            if (shouldPlay) attemptPlay();
          }}
          onCanPlay={() => {
            setVideoLoaded(true);
            if (shouldPlay) attemptPlay();
          }}
          onPlaying={() => setVideoLoaded(true)}
          onError={handleVideoError}
          className={`absolute inset-0 w-full h-full object-cover rounded-[16px] sm:rounded-[18px] pointer-events-none transition-opacity duration-300 ${
            videoLoaded ? 'opacity-100' : 'opacity-0'
          }`}
          style={{ transform: 'translateZ(0)' }}
        />
      )}
    </div>
  );
};

export const ShopTheLook: React.FC<ShopTheLookProps> = ({ onNavigate }) => {
  const [items, setItems] = useState<ShopTheLookItem[]>(DEFAULT_SHOP_THE_LOOK_ITEMS);
  const sectionRef = useRef<HTMLElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const set1Ref = useRef<HTMLDivElement>(null);
  const cachedSetWidthRef = useRef<number>(0);

  const [isSectionNearView, setIsSectionNearView] = useState(false);
  const [isSectionInView, setIsSectionInView] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  const isDraggingRef = useRef(false);
  const startXRef = useRef(0);
  const scrollLeftStartRef = useRef(0);
  const dragDistanceRef = useRef(0);
  const isInteractingRef = useRef(false);
  const resumeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Sync with API while retaining instant default loading
  useEffect(() => {
    let isMounted = true;
    fetch('/api/shop-the-look')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (isMounted && Array.isArray(data) && data.length > 0) {
          const active = data.filter((item) => item.isActive !== false);
          if (active.length > 0) {
            setItems(active);
          }
        }
      })
      .catch(() => {});
    return () => {
      isMounted = false;
    };
  }, []);

  // Two-tier vertical visibility observer:
  // 1) Near-view (600px margin): starts warming lightweight faststart videos BEFORE user reaches section
  // 2) Active-view (250px margin): plays all visible cards continuously and pauses when scrolled far away
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;

    if (typeof IntersectionObserver === 'undefined') {
      setIsSectionNearView(true);
      setIsSectionInView(true);
      return;
    }

    const nearObserver = new IntersectionObserver(
      (entries) => {
        const [entry] = entries;
        if (entry.isIntersecting) {
          setIsSectionNearView(true);
        }
      },
      { rootMargin: '600px 0px', threshold: 0.01 }
    );

    const activeObserver = new IntersectionObserver(
      (entries) => {
        const [entry] = entries;
        setIsSectionInView(entry.isIntersecting);
        if (entry.isIntersecting) {
          setIsSectionNearView(true);
        }
      },
      { rootMargin: '250px 0px', threshold: 0.01 }
    );

    nearObserver.observe(el);
    activeObserver.observe(el);
    return () => {
      nearObserver.disconnect();
      activeObserver.disconnect();
    };
  }, []);

  // Measure set1 width once & on resize via ResizeObserver (eliminates forced reflows in rAF/scroll)
  useEffect(() => {
    const set1 = set1Ref.current;
    if (!set1) return;

    const measure = () => {
      cachedSetWidthRef.current = set1.offsetWidth;
    };
    measure();

    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver((entries) => {
        for (const entry of entries) {
          cachedSetWidthRef.current = entry.contentRect.width;
        }
      });
      ro.observe(set1);
      return () => ro.disconnect();
    }
  }, [items]);

  // Smooth infinite marquee drift — ONLY runs while section is visible in viewport
  useEffect(() => {
    if (!isSectionInView || isHovered) return;
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    let animationFrameId: number;
    let lastTime = performance.now();
    const SPEED = 38;

    const tick = (currentTime: number) => {
      const dt = Math.min((currentTime - lastTime) / 1000, 0.05);
      lastTime = currentTime;

      const el = scrollRef.current;
      const setWidth = cachedSetWidthRef.current;

      if (el && setWidth > 0 && !isInteractingRef.current && document.visibilityState === 'visible') {
        el.scrollLeft += SPEED * dt;

        // Seamless 2-set infinite wrap
        if (el.scrollLeft >= setWidth) {
          el.scrollLeft -= setWidth;
        }
      }

      animationFrameId = requestAnimationFrame(tick);
    };

    animationFrameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animationFrameId);
  }, [isSectionInView, isHovered]);

  // Manual scroll wrap check using cached width (zero forced reflow)
  const handleScroll = useCallback(() => {
    const el = scrollRef.current;
    const setWidth = cachedSetWidthRef.current;
    if (!el || setWidth <= 0) return;

    if (el.scrollLeft >= setWidth) {
      el.scrollLeft -= setWidth;
    } else if (el.scrollLeft <= 0 && isInteractingRef.current) {
      el.scrollLeft += setWidth;
    }
  }, []);

  // Desktop Mouse Drag
  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = scrollRef.current;
    if (!el) return;

    isDraggingRef.current = true;
    isInteractingRef.current = true;
    startXRef.current = e.pageX;
    scrollLeftStartRef.current = el.scrollLeft;
    dragDistanceRef.current = 0;

    if (resumeTimeoutRef.current) clearTimeout(resumeTimeoutRef.current);
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current) return;
    const el = scrollRef.current;
    if (!el) return;

    e.preventDefault();
    const deltaX = e.pageX - startXRef.current;
    dragDistanceRef.current = Math.abs(deltaX);
    el.scrollLeft = scrollLeftStartRef.current - deltaX;
  };

  const handleMouseUp = () => {
    if (!isDraggingRef.current) return;
    isDraggingRef.current = false;

    if (resumeTimeoutRef.current) clearTimeout(resumeTimeoutRef.current);
    resumeTimeoutRef.current = setTimeout(() => {
      isInteractingRef.current = false;
    }, 1200);
  };

  // Mobile Touch Swipe
  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    const el = scrollRef.current;
    if (!el) return;

    isInteractingRef.current = true;
    startXRef.current = e.touches[0].pageX;
    scrollLeftStartRef.current = el.scrollLeft;
    dragDistanceRef.current = 0;

    if (resumeTimeoutRef.current) clearTimeout(resumeTimeoutRef.current);
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    const deltaX = e.touches[0].pageX - startXRef.current;
    dragDistanceRef.current = Math.abs(deltaX);
  };

  const handleTouchEnd = () => {
    if (resumeTimeoutRef.current) clearTimeout(resumeTimeoutRef.current);
    resumeTimeoutRef.current = setTimeout(() => {
      isInteractingRef.current = false;
    }, 1500);
  };

  const handleCardClick = () => {
    if (dragDistanceRef.current > 10) return;
    if (onNavigate) {
      onNavigate('/sarees');
    } else {
      window.location.href = '/sarees';
    }
  };

  return (
    <section
      ref={sectionRef}
      aria-label="Shop The Look"
      className="bg-[#18060b] py-14 sm:py-20 lg:py-24 overflow-hidden relative select-none"
    >
      {/* Centered Master White Serif Heading */}
      <div className="text-center mb-8 sm:mb-12 md:mb-14 px-4">
        <h2 className="font-serif text-3xl sm:text-4xl lg:text-[42px] font-bold text-white tracking-normal leading-tight">
          Shop The Look
        </h2>
      </div>

      {/* Infinite Horizontal Carousel (2 seamless sets) */}
      <div
        ref={scrollRef}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => {
          setIsHovered(false);
          handleMouseUp();
        }}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onScroll={handleScroll}
        className="w-full overflow-x-auto scrollbar-none flex cursor-grab active:cursor-grabbing pb-2"
        style={{
          scrollbarWidth: 'none',
          msOverflowStyle: 'none',
          WebkitOverflowScrolling: 'touch',
        }}
      >
        <div className="flex items-center shrink-0">
          {/* Set 1 */}
          <div ref={set1Ref} className="flex items-center gap-4 sm:gap-[18px] pr-4 sm:pr-[18px] shrink-0">
            {items.map((item) => {
              const cardKey = `set1-${item.id}`;
              return (
                <ReelCard
                  key={cardKey}
                  item={item}
                  onClick={handleCardClick}
                  isSectionNearView={isSectionNearView}
                  isSectionInView={isSectionInView}
                  scrollContainerRef={scrollRef}
                />
              );
            })}
          </div>

          {/* Set 2 (Seamless loop continuation) */}
          <div aria-hidden="true" className="flex items-center gap-4 sm:gap-[18px] pr-4 sm:pr-[18px] shrink-0">
            {items.map((item) => {
              const cardKey = `set2-${item.id}`;
              return (
                <ReelCard
                  key={cardKey}
                  item={item}
                  onClick={handleCardClick}
                  isSectionNearView={isSectionNearView}
                  isSectionInView={isSectionInView}
                  scrollContainerRef={scrollRef}
                />
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
