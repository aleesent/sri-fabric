import React, { useState, useEffect, useRef } from 'react';
import { getResponsiveImageConfig } from '../utils/mediaOptimization.ts';

export interface LazyImageProps extends Omit<React.ImgHTMLAttributes<HTMLImageElement>, 'src'> {
  src?: string | null;
  alt: string;
  fallbackSrc?: string;
  priority?: boolean;
  aspectRatio?: string;
  containerClassName?: string;
  showSkeleton?: boolean;
}

const DEFAULT_FALLBACK_SVG =
  'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="300" height="400" viewBox="0 0 300 400"><rect width="100%" height="100%" fill="%23f7f4ee"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="%23a8a29e" font-family="serif" font-size="14">SRI FABRICS</text></svg>';

export const LazyImage: React.FC<LazyImageProps> = ({
  src,
  alt,
  fallbackSrc = DEFAULT_FALLBACK_SVG,
  priority = false,
  aspectRatio,
  containerClassName = '',
  className = '',
  width,
  height,
  sizes,
  srcSet,
  showSkeleton = true,
  onLoad,
  onError,
  ...rest
}) => {
  const [isLoaded, setIsLoaded] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [isInView, setIsInView] = useState(priority);
  const containerRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const prevSrcRef = useRef(src);

  // IntersectionObserver for smooth lazy-loading below the fold
  useEffect(() => {
    if (priority) {
      setIsInView(true);
      return;
    }

    const element = containerRef.current;
    if (!element) return;

    if (typeof IntersectionObserver === 'undefined') {
      setIsInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const [entry] = entries;
        if (entry.isIntersecting) {
          setIsInView(true);
          observer.disconnect();
        }
      },
      {
        rootMargin: '250px 0px',
        threshold: 0.01,
      }
    );

    observer.observe(element);
    return () => observer.disconnect();
  }, [priority]);

  // Reset state only when src actually changes to a new URL
  useEffect(() => {
    if (prevSrcRef.current !== src) {
      prevSrcRef.current = src;
      setIsLoaded(false);
      setHasError(false);
    }
  }, [src]);

  const handleImageLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    setIsLoaded(true);
    if (onLoad) onLoad(e);
  };

  const handleImageError = (e: React.SyntheticEvent<HTMLImageElement>) => {
    setHasError(true);
    setIsLoaded(true);
    if (onError) onError(e);
  };

  const responsive = !hasError && src ? getResponsiveImageConfig(src, sizes) : { src: undefined };
  const imageSrc = !src || hasError ? fallbackSrc : responsive.src || src;
  const resolvedSrcSet = !hasError ? srcSet || responsive.srcSet : undefined;
  const resolvedSizes = !hasError ? sizes || responsive.sizes : undefined;

  // Reveal immediately if the image is already decoded from browser cache
  useEffect(() => {
    const img = imgRef.current;
    if (isInView && img && img.complete && img.naturalWidth > 0) {
      setIsLoaded(true);
    }
  }, [isInView, imageSrc]);

  return (
    <div
      ref={containerRef}
      className={`relative overflow-hidden ${showSkeleton && !isLoaded ? 'bg-[#f4efe8]' : ''} ${containerClassName}`}
      style={aspectRatio ? { aspectRatio } : undefined}
    >
      {isInView && (
        <img
          ref={imgRef}
          src={imageSrc}
          srcSet={resolvedSrcSet}
          sizes={resolvedSizes}
          alt={alt}
          width={width}
          height={height}
          loading={priority ? 'eager' : 'lazy'}
          decoding={priority ? 'sync' : 'async'}
          referrerPolicy="no-referrer"
          onLoad={handleImageLoad}
          onError={handleImageError}
          className={`${className} transition-opacity duration-300 ease-out ${
            isLoaded ? 'opacity-100' : 'opacity-0'
          }`}
          {...rest}
        />
      )}
    </div>
  );
};
