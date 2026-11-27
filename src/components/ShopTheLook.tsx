import React, { useState, useEffect, useRef, useCallback } from 'react';
import { ShopTheLookItem } from '../types/index.ts';
import { DEFAULT_SHOP_THE_LOOK_ITEMS } from '../data/shopTheLook.ts';
import {
  claimActiveVideo,
  getResponsiveImageConfig,
  optimizeCloudinaryVideoUrl,
  releaseActiveVideo,
} from '../utils/mediaOptimization.ts';

interface ShopTheLookProps {
  onNavigate?: (path: string) => void;
  onRequestEnquiry?: (fabricName?: string) => void;
}

interface ReelCardProps {
  item: ShopTheLookItem;
  onClick: () => void;
  isActiveVideo: boolean;
  onActivate: () => void;
}

const isImage = (url?: string) => {
  if (!url) return false;
  return !url.endsWith('.mp4') && !url.includes('.mp4') && !url.includes('/video/');
};

const ReelCard: React.FC<ReelCardProps> = ({ item, onClick, isActiveVideo, onActivate }) => {
  const [videoError, setVideoError] = useState(false);
  const [videoLoaded, setVideoLoaded] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  const rawPoster = isImage(item.posterUrl) ? item.posterUrl : undefined;
  const posterImage = rawPoster ? getResponsiveImageConfig(rawPoster).src || rawPoster : undefined;
  const optimizedVideoUrl = optimizeCloudinaryVideoUrl(item.videoUrl);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    if (isActiveVideo && !videoError) {
      claimActiveVideo(video);
      video.muted = true;
      video.defaultMuted = true;
      const playPromise = video.play();
      if (playPromise !== undefined) {
        playPromise.catch(() => {
          video.muted = true;
          video.play().catch(() => {});
        });
      }
    } else if (!video.paused) {
      video.pause();
      releaseActiveVideo(video);
    }

    return () => {
      releaseActiveVideo(video);
    };
  }, [isActiveVideo, videoError]);

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={`Explore ${item.title} saree collection`}
      onClick={onClick}
      onMouseEnter={onActivate}
      onFocus={onActivate}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick();
        }
      }}
      className="relative shrink-0 w-[215px] sm:w-[235px] md:w-[250px] aspect-[9/16] rounded-[16px] sm:rounded-[18px] overflow-hidden bg-[#1f0910] shadow-2xl cursor-pointer group transition-transform duration-300 hover:scale-[1.02] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#dfb15b]"
      style={{ userSelect: 'none' }}
    >
      {/* Background Lightweight WebP Poster Image */}
      {posterImage && (
        <img
          src={posterImage}
          alt={item.title}
          width={250}
          height={444}
          className={`absolute inset-0 w-full h-full object-cover rounded-[16px] sm:rounded-[18px] pointer-events-none transition-opacity duration-500 ${
            isActiveVideo && videoLoaded ? 'opacity-0' : 'opacity-100'
          }`}
          loading="lazy"
          decoding="async"
        />
      )}

      {/* Only mount & play video on the single active reel in viewport to save bandwidth & prevent simultaneous decoding */}
      {isActiveVideo && !videoError && (
        <video
          ref={videoRef}
          src={optimizedVideoUrl}
          poster={posterImage}
          autoPlay
          muted
          loop
          playsInline
          preload="none"
          onLoadedData={() => setVideoLoaded(true)}
          onPlaying={() => {
            claimActiveVideo(videoRef.current);
            setVideoLoaded(true);
          }}
          onError={() => setVideoError(true)}
          className={`absolute inset-0 w-full h-full object-cover rounded-[16px] sm:rounded-[18px] pointer-events-none transition-opacity duration-500 ${
            videoLoaded ? 'opacity-100' : 'opacity-0'
          }`}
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

  const [isSectionInView, setIsSectionInView] = useState(false);
  const [activeReelKey, setActiveReelKey] = useState<string | null>(null);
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

  // Track section viewport visibility: pause rAF & video playback completely when outside viewport
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;

    if (typeof IntersectionObserver === 'undefined') {
      setIsSectionInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const [entry] = entries;
        setIsSectionInView(entry.isIntersecting);
      },
      { rootMargin: '80px 0px', threshold: 0.05 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Default active video to the first visible reel when section enters view; clear when out of view
  useEffect(() => {
    if (!isSectionInView) {
      setActiveReelKey(null);
      return;
    }
    if (!activeReelKey && items.length > 0) {
      setActiveReelKey(`set1-${items[0].id}`);
    }
  }, [isSectionInView, activeReelKey, items]);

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

      {/* Infinite Horizontal Carousel (2 seamless sets for 33% fewer DOM nodes) */}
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
                  isActiveVideo={isSectionInView && activeReelKey === cardKey}
                  onActivate={() => setActiveReelKey(cardKey)}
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
                  isActiveVideo={isSectionInView && activeReelKey === cardKey}
                  onActivate={() => setActiveReelKey(cardKey)}
                />
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
