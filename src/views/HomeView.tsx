import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Fabric,
  Collection,
  Category,
  HeroSlide,
  Testimonial,
  BlogPost,
} from '../types/index.ts';
import { FabricCard } from '../components/FabricCard.tsx';
import { HeroSlider } from '../components/HeroSlider.tsx';
import { ShopTheLook } from '../components/ShopTheLook.tsx';
import { ShopByCollection } from '../components/ShopByCollection.tsx';
import { LazyImage } from '../components/LazyImage.tsx';
import { LazyVideo } from '../components/LazyVideo.tsx';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Play,
  Diamond,
  Cog,
  Truck,
  Leaf,
  Star,
  Phone,
  Mail,
  MapPin,
  Sparkles,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';

interface HomeViewProps {
  onNavigate: (path: string) => void;
  onRequestEnquiry: (fabricName?: string) => void;
  onViewFabric: (slug: string) => void;
}

// Fabric / Loom Textile Outline Icon matching the minimal gold style of the reference image
const FabricLoomIcon: React.FC<{ className?: string }> = ({ className = 'w-7 h-7' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.35"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <rect x="3.5" y="4" width="17" height="16" rx="2.5" />
    <line x1="3.5" y1="9.5" x2="20.5" y2="9.5" />
    <line x1="3.5" y1="14.5" x2="20.5" y2="14.5" />
    <line x1="9" y1="4" x2="9" y2="20" />
    <line x1="15" y1="4" x2="15" y2="20" />
  </svg>
);



// Memory cache for instantaneous page switches and fast load
let cachedHomeData: {
  categories: Category[];
  collections: Collection[];
  randomPremiumFabrics: Fabric[];
  featuredFabrics: Fabric[];
  testimonials: Testimonial[];
  blogPosts: BlogPost[];
} | null = null;

export const HomeView: React.FC<HomeViewProps> = ({
  onNavigate,
  onRequestEnquiry,
  onViewFabric,
}) => {
  const [categories, setCategories] = useState<Category[]>(() => cachedHomeData?.categories || []);
  const [collections, setCollections] = useState<Collection[]>(() => cachedHomeData?.collections || []);
  const [allFabrics, setAllFabrics] = useState<Fabric[]>([]);
  const [randomPremiumFabrics, setRandomPremiumFabrics] = useState<Fabric[]>(
    () => cachedHomeData?.randomPremiumFabrics || []
  );
  const [featuredFabrics, setFeaturedFabrics] = useState<Fabric[]>(() => cachedHomeData?.featuredFabrics || []);
  const [testimonials, setTestimonials] = useState<Testimonial[]>(() => cachedHomeData?.testimonials || []);
  const [blogPosts, setBlogPosts] = useState<BlogPost[]>(() => cachedHomeData?.blogPosts || []);

  const [currentTestimonial, setCurrentTestimonial] = useState(0);
  const [isVideoModalOpen, setIsVideoModalOpen] = useState(false);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterStatus, setNewsletterStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [newsletterMsg, setNewsletterMsg] = useState('');
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(null);

  const homeFaqs = [
    {
      q: 'Why is SRI FABRIC regarded as a leading fabric wholesaler and manufacturer in Surat?',
      a: 'Operating in the heart of Surat’s historic Ring Road Textile Market, SRI FABRIC combines high-speed European rapier & Jacquard looms with industrial-grade digital textile printing. We bridge mill-floor manufacturing with transparent B2B wholesale supply, offering bridal couture houses, garment manufacturers, and textile retailers direct mill pricing, certified colorfastness, and dependable delivery schedules.',
    },
    {
      q: 'What is the Minimum Order Quantity (MOQ) for wholesale fabrics, sarees, and suits?',
      a: 'For catalogued ready-stock fabrics and running saree collections, our standard MOQ starts from just 50 to 100 meters per design or 10–20 sarees per set. For bespoke mill-woven Jacquard patterns or custom digital print production, MOQs are customized to your project requirements with fast-turnaround lab dips and sample swatches.',
    },
    {
      q: 'Can fashion designers, boutiques, and apparel brands request physical fabric sample swatches?',
      a: 'Yes. We provide curated swatch folders, feeler cuts, and digital strike-offs delivered directly to your design studio or production facility across India and worldwide. Swatches enable you to verify thread density, GSM weight, hand-feel, drape, and luster before committing to commercial bulk rolls.',
    },
    {
      q: 'What wholesale fabrics and ethnic collections are available at SRI FABRIC?',
      a: 'Our Surat mill produces wholesale bridal and festive Sarees, pure & blend Viscose Chinon, Organza, Modal Chanderi, Georgette, premium Crepe, digital printed Dupattas, unstitched Top + Dupatta suits, and custom Jacquard woven textiles. All fabrics are woven with AZO-free dyes and tested zari filaments.',
    },
    {
      q: 'How fast are wholesale textile consignments dispatched from Surat to other cities?',
      a: 'Surat is connected to India’s most robust road transport, air freight, and container port logistics. Bulk dispatches typically arrive in Mumbai within 24 hours, Ahmedabad in 24 hours, Delhi and Jaipur in 48 hours, and Bengaluru and Chennai in 48 to 72 hours with comprehensive consignment tracking.',
    },
    {
      q: 'How can wholesale buyers submit bulk enquiries or schedule a mill visit in Surat?',
      a: 'Wholesale buyers can submit instant RFQs through our online portal, connect with our B2B textile advisory desk via WhatsApp at +91 98751 98837, or arrange a private viewing at our Surat showroom and loom facility.',
    },
  ];

  // Fetch or revalidate dynamic content in background
  const fetchAllHomeData = (forceFresh = false) => {
    const bust = forceFresh ? `?_t=${Date.now()}` : '';
    Promise.all([
      fetch(`/api/categories${bust}`).then((r) => r.json()).catch(() => []),
      fetch(`/api/collections${bust}`).then((r) => r.json()).catch(() => []),
      fetch(`/api/fabrics${bust}`).then((r) => r.json()).catch(() => []),
      fetch(`/api/testimonials${bust}`).then((r) => r.json()).catch(() => []),
      fetch(`/api/blog${bust}`).then((r) => r.json()).catch(() => []),
    ]).then(([catData, colData, fabData, testData, blogData]) => {
      const cats = Array.isArray(catData) ? catData : [];
      const cols = Array.isArray(colData) ? colData : [];
      const allFabs = Array.isArray(fabData) ? (fabData as Fabric[]) : [];
      const tests = Array.isArray(testData) ? testData : [];
      const blogs = Array.isArray(blogData) ? blogData.slice(0, 4) : [];

      // Select 6 random products from the catalog (ensures 6 cards on phone view in a balanced 2x3 grid and 6 cards on desktop)
      const pool = allFabs.length > 0 && allFabs.length < 6 ? [...allFabs, ...allFabs] : allFabs;
      const shuffled = [...pool].sort(() => 0.5 - Math.random());
      const randomSix = shuffled.slice(0, 6);

      setCategories(cats);
      setCollections(cols);
      setAllFabrics(allFabs);
      setRandomPremiumFabrics(randomSix);
      setFeaturedFabrics(allFabs.slice(0, 8));
      setTestimonials(tests);
      setBlogPosts(blogs);

      cachedHomeData = {
        categories: cats,
        collections: cols,
        randomPremiumFabrics: randomSix,
        featuredFabrics: allFabs.slice(0, 8),
        testimonials: tests,
        blogPosts: blogs,
      };
    }).catch((err) => console.error('Error fetching home data:', err));
  };

  // Filter top + dupatta products for dedicated Exclusive Mill Collection section
  const featuredTopDupatta = useMemo(() => {
    const tdList = allFabrics.filter((fabric) => {
      const typeStr = (fabric.fabricType || '').toLowerCase();
      const nameStr = (fabric.name || '').toLowerCase();
      const kwStr = (fabric.keywords || '').toLowerCase();
      return (
        typeStr.includes('top') ||
        typeStr.includes('dupatta') ||
        typeStr.includes('kurti') ||
        nameStr.includes('top') ||
        nameStr.includes('dupatta') ||
        nameStr.includes('kurta') ||
        nameStr.includes('kurti') ||
        nameStr.includes('suit') ||
        kwStr.includes('sri-td') ||
        kwStr.includes('top') ||
        kwStr.includes('dupatta')
      );
    });

    if (tdList.length >= 4) {
      return tdList.slice(0, 8);
    }

    // Fallback: supplement if needed to ensure at least 4-8 cards are displayed
    const others = allFabrics.filter((f) => !tdList.some((t) => t.id === f.id));
    return [...tdList, ...others].slice(0, 8);
  }, [allFabrics]);

  // Dedicated Featured Sarees list
  const featuredSarees = useMemo(() => {
    const sarees = allFabrics.filter((fabric) => {
      const typeStr = (fabric.fabricType || '').toLowerCase();
      const kwStr = (fabric.keywords || '').toLowerCase();
      return (
        fabric.categoryId === 1 ||
        kwStr.includes('sri-sar') ||
        (typeStr.includes('saree') && !kwStr.includes('sri-fab') && !kwStr.includes('sri-td'))
      );
    });
    return sarees.length > 0 ? sarees.slice(0, 8) : featuredFabrics;
  }, [allFabrics, featuredFabrics]);

  // Dedicated Featured Fabrics (Printed Fabrics from SRI_FABRIC3 catalog)
  const featuredMillFabrics = useMemo(() => {
    const fabList = allFabrics.filter((fabric) => {
      const typeStr = (fabric.fabricType || '').toLowerCase();
      const kwStr = (fabric.keywords || '').toLowerCase();
      return (
        fabric.categoryId === 3 ||
        kwStr.includes('sri-fab') ||
        (typeStr.includes('fabric') && !kwStr.includes('sri-sar') && !kwStr.includes('sri-td'))
      );
    });
    return fabList.length > 0 ? fabList.slice(0, 8) : [];
  }, [allFabrics]);

  useEffect(() => {
    fetchAllHomeData(false);

    // Instant real-time updates when admin makes changes
    const handleStoreUpdate = () => fetchAllHomeData(true);
    const handleStorage = (e: StorageEvent) => {
      if (e.key === 'sri_store_updated') fetchAllHomeData(true);
    };
    const handleFocus = () => fetchAllHomeData(false);

    window.addEventListener('store-data-updated', handleStoreUpdate);
    window.addEventListener('storage', handleStorage);
    window.addEventListener('focus', handleFocus);

    return () => {
      window.removeEventListener('store-data-updated', handleStoreUpdate);
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('focus', handleFocus);
    };
  }, []);

  const handleNewsletterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;

    setNewsletterStatus('loading');
    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: newsletterEmail }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to subscribe');
      setNewsletterStatus('success');
      setNewsletterMsg(data.message || 'Subscribed successfully!');
      setNewsletterEmail('');
    } catch (err: any) {
      setNewsletterStatus('error');
      setNewsletterMsg(err.message || 'Subscription failed');
    }
  };

  const activeTestimonial = testimonials[currentTestimonial] || {
    clientName: 'Praveenbhai Patel (Surat)',
    country: 'India',
    testimonial: '“We have been regular buyers of digital printed viscose chinon and organza fabrics from SRI FABRIC for our wholesale counter on Ring Road. Their lot-to-lot color fastness, sharpness of print, and ready dispatch within 48 hours have made them our most dependable textile partner in Surat.”',
    rating: 5,
  };

  const handleSpaNav = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0) {
      e.preventDefault();
      onNavigate(path);
    }
  };

  const handleSpaFabric = (e: React.MouseEvent<HTMLAnchorElement>, slug: string) => {
    if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0) {
      e.preventDefault();
      onViewFabric(slug);
    }
  };

  return (
    <div className="space-y-0">
      <h1 className="sr-only">SRI FABRIC – Wholesale Fabrics &amp; Sarees Supplier in Surat</h1>

      {/* ============================================================ */}
      {/* 1. HERO SECTION (100% pure visual banner, no text, no buttons, clickable redirect) */}
      {/* ============================================================ */}
      <HeroSlider
        targetPage="home"
        autoPlayDelay={2000}
        onNavigate={onNavigate}
        onRequestEnquiry={onRequestEnquiry}
        variant="screen-fit"
      />

      {/* ============================================================ */}
      {/* 2. TRUST / USP STRIP (Exact recreation of reference image)    */}
      {/* ============================================================ */}
      <section aria-labelledby="trust-strip-heading" className="bg-[#FAF6EE] py-10 sm:py-14 px-4 sm:px-6 lg:px-8 border-b border-[#EAE4D7]">
        <h2 id="trust-strip-heading" className="sr-only">Our Textile Standards</h2>
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-y-8 sm:gap-y-10 lg:gap-0">
            {/* 1. PREMIUM QUALITY (Row 1, Col 1) */}
            <div className="relative flex flex-col items-center text-center px-3 sm:px-6 lg:px-8 h-full justify-start">
              <Diamond className="w-6 h-6 sm:w-7 sm:h-7 text-[#9E7D3B] shrink-0" strokeWidth={1.35} />
              <h3 className="font-sans font-bold text-[11px] sm:text-[13px] lg:text-[14px] uppercase tracking-wider text-[#4a1122] mt-2.5 sm:mt-3.5 mb-1 sm:mb-1.5 min-h-[32px] sm:min-h-[36px] flex items-center justify-center text-center">
                PREMIUM QUALITY
              </h3>
              <p className="font-sans text-[11px] sm:text-[12px] lg:text-[13px] text-[#555555] leading-relaxed max-w-[200px] sm:max-w-[260px] mx-auto">
                Finest fabrics, superior finish and strict thread inspection.
              </p>
              {/* Thin Vertical Gold Divider for Desktop */}
              <div
                className="hidden lg:block absolute right-0 top-1/2 -translate-y-1/2 w-[1px] h-[75px] bg-[#B8934C]/35"
                aria-hidden="true"
              />
              {/* Thin Vertical Divider for Mobile & Tablet (right of Col 1) */}
              <div
                className="block lg:hidden absolute right-0 top-1/2 -translate-y-1/2 w-[1px] h-[70%] bg-[#B8934C]/25"
                aria-hidden="true"
              />
              {/* Thin Horizontal Divider for Mobile & Tablet (below Row 1) */}
              <div
                className="block lg:hidden absolute -bottom-4 left-3 right-3 h-[1px] bg-[#B8934C]/20"
                aria-hidden="true"
              />
            </div>

            {/* 2. ADVANCED MANUFACTURING (Row 1, Col 2) */}
            <div className="relative flex flex-col items-center text-center px-3 sm:px-6 lg:px-8 h-full justify-start">
              <Cog className="w-6 h-6 sm:w-7 sm:h-7 text-[#9E7D3B] shrink-0" strokeWidth={1.35} />
              <h3 className="font-sans font-bold text-[11px] sm:text-[13px] lg:text-[14px] uppercase tracking-wider text-[#4a1122] mt-2.5 sm:mt-3.5 mb-1 sm:mb-1.5 min-h-[32px] sm:min-h-[36px] flex items-center justify-center text-center">
                ADVANCED MANUFACTURING
              </h3>
              <p className="font-sans text-[11px] sm:text-[12px] lg:text-[13px] text-[#555555] leading-relaxed max-w-[200px] sm:max-w-[260px] mx-auto">
                Modern high-speed rapier & Jacquard looms for flawless weave.
              </p>
              {/* Thin Vertical Gold Divider for Desktop */}
              <div
                className="hidden lg:block absolute right-0 top-1/2 -translate-y-1/2 w-[1px] h-[75px] bg-[#B8934C]/35"
                aria-hidden="true"
              />
              {/* Thin Horizontal Divider for Mobile & Tablet (below Row 1) */}
              <div
                className="block lg:hidden absolute -bottom-4 left-3 right-3 h-[1px] bg-[#B8934C]/20"
                aria-hidden="true"
              />
            </div>

            {/* 3. DIRECT MILL STUDIO (Row 2, Col 1) */}
            <div className="relative flex flex-col items-center text-center px-3 sm:px-6 lg:px-8 h-full justify-start">
              <FabricLoomIcon className="w-6 h-6 sm:w-7 sm:h-7 text-[#9E7D3B] shrink-0" />
              <h3 className="font-sans font-bold text-[11px] sm:text-[13px] lg:text-[14px] uppercase tracking-wider text-[#4a1122] mt-2.5 sm:mt-3.5 mb-1 sm:mb-1.5 min-h-[32px] sm:min-h-[36px] flex items-center justify-center text-center">
                DIRECT MILL STUDIO
              </h3>
              <p className="font-sans text-[11px] sm:text-[12px] lg:text-[13px] text-[#555555] leading-relaxed max-w-[200px] sm:max-w-[260px] mx-auto">
                Wholesale design collections, bulk dispatch, and dedicated client advisory.
              </p>
              {/* Thin Vertical Gold Divider for Desktop */}
              <div
                className="hidden lg:block absolute right-0 top-1/2 -translate-y-1/2 w-[1px] h-[75px] bg-[#B8934C]/35"
                aria-hidden="true"
              />
              {/* Thin Vertical Divider for Mobile & Tablet (right of Col 1) */}
              <div
                className="block lg:hidden absolute right-0 top-1/2 -translate-y-1/2 w-[1px] h-[70%] bg-[#B8934C]/25"
                aria-hidden="true"
              />
            </div>

            {/* 4. SUSTAINABLE PRACTICES (Row 2, Col 2) */}
            <div className="relative flex flex-col items-center text-center px-3 sm:px-6 lg:px-8 h-full justify-start">
              <Leaf className="w-6 h-6 sm:w-7 sm:h-7 text-[#9E7D3B] shrink-0" strokeWidth={1.35} />
              <h3 className="font-sans font-bold text-[11px] sm:text-[13px] lg:text-[14px] uppercase tracking-wider text-[#4a1122] mt-2.5 sm:mt-3.5 mb-1 sm:mb-1.5 min-h-[32px] sm:min-h-[36px] flex items-center justify-center text-center">
                SUSTAINABLE PRACTICES
              </h3>
              <p className="font-sans text-[11px] sm:text-[12px] lg:text-[13px] text-[#555555] leading-relaxed max-w-[200px] sm:max-w-[260px] mx-auto">
                AZO-free dyes, zero-liquid discharge, and ethical sourcing.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ============================================================ */}
      {/* SHOP THE LOOK — CONTINUOUS MOVING VIDEO MARQUEE SECTION       */}
      {/* ============================================================ */}
      <ShopTheLook
        onNavigate={onNavigate}
        onRequestEnquiry={onRequestEnquiry}
      />

      {/* ============================================================ */}
      {/* 3B. EXCLUSIVE MILL COLLECTION — FEATURED PRINTED FABRICS     */}
      {/* (Positioned directly above "OUR PREMIUM SELECTION")           */}
      {/* ============================================================ */}
      {featuredMillFabrics.length > 0 && (
        <section className="bg-[#faf7f2] py-16 px-4 sm:px-8 border-b border-stone-200">
          <div className="max-w-7xl mx-auto">
            <div className="flex items-center justify-between mb-10 pb-4 border-b border-stone-300">
              <div>
                <span className="text-[#4a1122] text-xs font-semibold uppercase tracking-[0.2em]">
                  EXCLUSIVE MILL COLLECTION
                </span>
                <h2 className="font-serif text-3xl font-bold text-[#4a1122]">
                  FEATURED PRINTED FABRICS
                </h2>
              </div>

              <a
                href="/fabrics"
                onClick={(e) => handleSpaNav(e, '/fabrics')}
                className="text-xs font-semibold uppercase tracking-wider text-[#4a1122] hover:text-[#781934] transition-colors flex items-center gap-1"
              >
                <span>VIEW ALL FABRICS</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </a>
            </div>

            {/* Cards Grid - 3:4 Portrait Cards Grid matching Exclusive Mill styling */}
            <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-6">
              {featuredMillFabrics.map((fabric) => (
                <FabricCard
                  key={fabric.id}
                  fabric={fabric}
                  onViewDetails={onViewFabric}
                  onRequestEnquiry={onRequestEnquiry}
                />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ============================================================ */}
      {/* 4. PREMIUM FABRICS SECTION (9:16 Minimal Cards - 5 Cards)   */}
      {/* ============================================================ */}
      <section className="bg-gradient-to-b from-[#3d0d1a] via-[#4a1122] to-[#340915] text-[#f7eedf] py-9 sm:py-12 px-3 sm:px-6 w-full">
        <div className="w-full lg:w-[82%] max-w-[1500px] mx-auto">
          {/* Minimal Section Header */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-5 sm:mb-6 gap-3">
            <div>
              <span className="text-[#dfb15b] text-xs font-semibold uppercase tracking-[0.25em]">
                OUR PREMIUM SELECTION
              </span>
              <h2 className="font-serif text-2xl sm:text-3xl lg:text-4xl font-bold text-white tracking-tight mt-1">
                Timeless Fabrics. Endless Possibilities.
              </h2>
            </div>

            <a
              href="/sarees"
              onClick={(e) => handleSpaNav(e, '/sarees')}
              className="self-start sm:self-auto px-4 py-2 sm:px-5 sm:py-2.5 bg-[#dfb15b] hover:bg-[#ebd08f] text-[#24060d] text-xs font-bold uppercase tracking-wider rounded transition-colors flex items-center gap-1.5 shadow shrink-0"
            >
              <span>EXPLORE ALL SAREES</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </a>
          </div>

          {/* 9:16 Editorial Minimal Product Cards Grid - 6 Cards for Perfect Fit on Phone (2x3) & Desktop (1x6) */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 sm:gap-3.5 lg:gap-4 w-full">
            {randomPremiumFabrics.length === 0
              ? [1, 2, 3, 4, 5, 6].map((i) => (
                  <div
                    key={i}
                    className="aspect-[9/16] w-full rounded-lg bg-white/5 border border-white/10"
                  />
                ))
              : randomPremiumFabrics.map((fabric) => (
                  <article
                    key={fabric.id}
                    className="group relative overflow-hidden rounded-lg bg-[#20050c] border border-[#dfb15b]/25 hover:border-[#dfb15b] transition-colors duration-300 shadow-xl"
                  >
                    <a
                      href={`/fabrics/${fabric.slug}`}
                      aria-label={`View ${fabric.name}`}
                      onClick={(e) => handleSpaFabric(e, fabric.slug)}
                      className="block relative aspect-[9/16] w-full overflow-hidden bg-black/40 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#dfb15b]"
                    >
                      <LazyImage
                        src={fabric.primaryImageUrl}
                        alt={fabric.name}
                        width={240}
                        height={426}
                        sizes="(max-width: 640px) 46vw, (max-width: 1024px) 30vw, 210px"
                        fallbackSrc="/slides/hero-fabrics-home.jpg"
                        className="w-full h-full object-cover object-top transition-transform duration-700 ease-out group-hover:scale-105"
                        containerClassName="w-full h-full"
                      />

                      {/* Subtle Bottom Vignette */}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent pointer-events-none" />

                      {/* Clean Minimal Title at Bottom */}
                      <div className="absolute bottom-0 inset-x-0 p-3 sm:p-4 text-left pointer-events-none">
                        <h3 className="font-serif text-xs sm:text-sm font-semibold text-white tracking-wide leading-snug line-clamp-2 group-hover:text-[#dfb15b] transition-colors">
                          {fabric.name}
                        </h3>
                      </div>
                    </a>
                  </article>
                ))}
          </div>
        </div>
      </section>

      {/* ============================================================ */}
      {/* UPPER-MIDDLE BRAND CAMPAIGN BANNER — FABRICS BEYOND BOUNDARIES */}
      {/* ============================================================ */}
      <section className="w-full bg-[#fcf9f2] overflow-hidden border-0">
        <div className="w-full max-w-[2000px] mx-auto">
          <LazyImage
            src="/sri3.webp"
            fallbackSrc="/sri3.png"
            alt="SRI FABRICS — Fabrics Beyond Boundaries Editorial Campaign"
            width={1983}
            height={793}
            className="w-full h-auto block object-contain border-0 outline-none"
            containerClassName="w-full"
            showSkeleton={false}
          />
        </div>
      </section>

      {/* ============================================================ */}
      {/* 5. ABOUT SRI FABRICS / MANUFACTURING (Split Section)         */}
      {/* ============================================================ */}
      <section className="bg-[#faf6f0] py-16 px-4 sm:px-8 border-b border-stone-200">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Left: Manufacturing Facility Video Container */}
          <div className="lg:col-span-6 w-full relative rounded-2xl overflow-hidden shadow-2xl border border-stone-300/80 aspect-video bg-[#1a050b] flex items-center justify-center">
            <LazyVideo
              src="https://res.cloudinary.com/isjnpcvp/video/upload/v1793690411/1103.mp4"
              poster="/printing1.webp"
              containerClassName="w-full h-full"
              className="w-full h-full"
              aspectRatio="16/9"
              objectFit="cover"
              showControls={true}
              badgeText="Mill Facility • Surat"
            />
          </div>

          {/* Right: Editorial About Copy */}
          <div className="lg:col-span-6 space-y-6">
            <div className="space-y-2">
              <span className="text-[#4a1122] text-xs font-semibold uppercase tracking-[0.25em]">
                ABOUT SRI FABRICS
              </span>
              <h2 className="font-serif text-3xl sm:text-4xl font-bold text-[#4a1122] leading-tight">
                Crafting Excellence in Every Thread
              </h2>
            </div>

            <p className="text-sm text-stone-600 leading-relaxed">
              At SRI Fabrics, we bring together heritage Indian weaving tradition, electronic precision technology, and superior filament yarn selection to deliver world-class textiles for global fashion markets. Our commitment to excellence ensures fabrics that inspire couturiers and endure across seasons.
            </p>

            {/* 3 Value Points */}
            <div className="space-y-4 pt-2">
              <div className="flex items-start gap-3.5">
                <div className="w-6 h-6 rounded-full bg-[#dfb15b]/20 text-[#4a1122] flex items-center justify-center shrink-0 mt-0.5">
                  <CheckCircle2 className="w-4 h-4 text-[#4a1122]" />
                </div>
                <div>
                  <h3 className="font-serif font-bold text-stone-900 text-sm">Wide Range of Fabrics</h3>
                  <p className="text-xs text-stone-600">From classic handloom brocades to contemporary high-twist micro-crepes.</p>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <div className="w-6 h-6 rounded-full bg-[#dfb15b]/20 text-[#4a1122] flex items-center justify-center shrink-0 mt-0.5">
                  <CheckCircle2 className="w-4 h-4 text-[#4a1122]" />
                </div>
                <div>
                  <h3 className="font-serif font-bold text-stone-900 text-sm">Expert Craftsmanship</h3>
                  <p className="text-xs text-stone-600">Supervised by multi-generational master weavers and textile engineers.</p>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <div className="w-6 h-6 rounded-full bg-[#dfb15b]/20 text-[#4a1122] flex items-center justify-center shrink-0 mt-0.5">
                  <CheckCircle2 className="w-4 h-4 text-[#4a1122]" />
                </div>
                <div>
                  <h3 className="font-serif font-bold text-stone-900 text-sm">On-Time Global Delivery</h3>
                  <p className="text-xs text-stone-600">Direct courier and container shipments trusted by international garment exporters.</p>
                </div>
              </div>
            </div>

            <div className="pt-2">
              <a
                href="/about"
                onClick={(e) => handleSpaNav(e, '/about')}
                className="inline-flex px-6 py-3 bg-[#4a1122] hover:bg-[#63182f] text-[#f7eedf] text-xs font-semibold uppercase tracking-wider rounded shadow transition-colors items-center gap-2"
              >
                <span>KNOW MORE</span>
                <ArrowRight className="w-3.5 h-3.5 text-[#dfb15b]" />
              </a>
            </div>
          </div>
        </div>
      </section>


      {/* ============================================================ */}
      {/* 7. EXCLUSIVE MILL COLLECTION — FEATURED SAREES               */}
      {/* ============================================================ */}
      {featuredSarees.length > 0 && (
        <section className="bg-[#faf7f2] py-16 px-4 sm:px-8 border-b border-stone-200">
          <div className="max-w-7xl mx-auto">
            <div className="flex items-center justify-between mb-10 pb-4 border-b border-stone-300">
              <div>
                <span className="text-[#4a1122] text-xs font-semibold uppercase tracking-[0.2em]">
                  EXCLUSIVE MILL COLLECTION
                </span>
                <h2 className="font-serif text-3xl font-bold text-[#4a1122]">
                  FEATURED SAREES
                </h2>
              </div>

              <a
                href="/sarees"
                onClick={(e) => handleSpaNav(e, '/sarees')}
                className="text-xs font-semibold uppercase tracking-wider text-[#4a1122] hover:text-[#781934] transition-colors flex items-center gap-1"
              >
                <span>VIEW ALL SAREES</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </a>
            </div>

            {/* Cards Grid - 3:4 Portrait Cards Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-6">
              {featuredSarees.map((fabric) => (
                <FabricCard
                  key={fabric.id}
                  fabric={fabric}
                  onViewDetails={onViewFabric}
                  onRequestEnquiry={onRequestEnquiry}
                />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ============================================================ */}
      {/* CATEGORY CARDS SECTION: SHOP BY COLLECTION CAROUSEL          */}
      {/* ============================================================ */}
      <ShopByCollection
        onNavigate={onNavigate}
        onViewFabric={onViewFabric}
        products={allFabrics}
      />

      {/* ============================================================ */}
      {/* 7B. EXCLUSIVE MILL COLLECTION — FEATURED TOP + DUPATTA       */}
      {/* ============================================================ */}
      {featuredTopDupatta.length > 0 && (
        <section className="bg-white py-16 px-4 sm:px-8 border-b border-stone-200">
          <div className="max-w-7xl mx-auto">
            <div className="flex items-center justify-between mb-10 pb-4 border-b border-stone-300">
              <div>
                <span className="text-[#4a1122] text-xs font-semibold uppercase tracking-[0.2em]">
                  EXCLUSIVE MILL COLLECTION
                </span>
                <h2 className="font-serif text-3xl font-bold text-[#4a1122]">
                  FEATURED TOP + DUPATTA
                </h2>
              </div>

              <a
                href="/top-dupatta"
                onClick={(e) => handleSpaNav(e, '/top-dupatta')}
                className="text-xs font-semibold uppercase tracking-wider text-[#4a1122] hover:text-[#781934] transition-colors flex items-center gap-1"
              >
                <span>VIEW ALL TOP + DUPATTA</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </a>
            </div>

            {/* Cards Grid - 3:4 Portrait Cards Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-6">
              {featuredTopDupatta.map((fabric) => (
                <FabricCard
                  key={fabric.id}
                  fabric={fabric}
                  onViewDetails={onViewFabric}
                  onRequestEnquiry={onRequestEnquiry}
                />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ============================================================ */}
      {/* 8. TESTIMONIALS SECTION ("WHY OUR CLIENTS SAY")               */}
      {/* ============================================================ */}
      <section className="bg-[#380b18] text-[#f7eedf] py-16 px-4 sm:px-8 border-b border-[#dfb15b]/30">
        <div className="max-w-4xl mx-auto text-center space-y-6">
          <span className="text-[#dfb15b] text-xs font-semibold uppercase tracking-[0.25em]">
            WHY OUR CLIENTS SAY
          </span>

          <blockquote className="font-serif italic text-xl sm:text-2xl lg:text-3xl text-white/95 leading-relaxed font-normal">
            {activeTestimonial.testimonial}
          </blockquote>

          {/* Client info */}
          <div className="flex flex-col items-center gap-2 pt-2">
            <div className="text-center">
              <p className="font-serif font-semibold text-lg sm:text-xl text-[#dfb15b] tracking-wide">
                {activeTestimonial.clientName}
              </p>
            </div>

            {/* Stars */}
            <div className="flex items-center gap-1 text-[#dfb15b]" aria-label={`Rated ${activeTestimonial.rating || 5} out of 5 stars`}>
              {[...Array(activeTestimonial.rating || 5)].map((_, i) => (
                <Star key={i} aria-hidden="true" className="w-4 h-4 fill-current" />
              ))}
            </div>
          </div>

          {/* Testimonial Controls */}
          {testimonials.length > 1 && (
            <div className="flex items-center justify-center gap-2 text-[#dfb15b] pt-4">
              <button
                type="button"
                onClick={() => setCurrentTestimonial((prev) => (prev - 1 + testimonials.length) % testimonials.length)}
                className="min-w-[44px] min-h-[44px] flex items-center justify-center hover:text-white transition-colors cursor-pointer rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[#dfb15b]"
                aria-label="Previous testimonial"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <div className="flex items-center">
                {testimonials.map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setCurrentTestimonial(i)}
                    aria-label={`Go to testimonial ${i + 1} of ${testimonials.length}`}
                    aria-current={i === currentTestimonial ? 'true' : undefined}
                    className="min-w-[44px] min-h-[44px] flex items-center justify-center cursor-pointer rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[#dfb15b]"
                  >
                    <span
                      aria-hidden="true"
                      className={`block h-2 rounded-full transition-colors duration-300 ${
                        i === currentTestimonial ? 'w-5 bg-[#dfb15b]' : 'w-2 bg-white/45'
                      }`}
                    />
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setCurrentTestimonial((prev) => (prev + 1) % testimonials.length)}
                className="min-w-[44px] min-h-[44px] flex items-center justify-center hover:text-white transition-colors cursor-pointer rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[#dfb15b]"
                aria-label="Next testimonial"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          )}
        </div>
      </section>

      {/* ============================================================ */}
      {/* 9. LATEST FROM OUR BLOG / INSIGHTS                            */}
      {/* ============================================================ */}
      <section className="bg-white py-16 px-4 sm:px-8 border-b border-stone-200">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center justify-between mb-10 pb-4 border-b border-stone-200">
            <div>
              <span className="text-[#4a1122] text-xs font-semibold uppercase tracking-[0.2em]">
                INDUSTRY INSIGHTS
              </span>
              <h2 className="font-serif text-3xl font-bold text-[#4a1122]">
                LATEST FROM OUR BLOG
              </h2>
            </div>

            <a
              href="/blog"
              onClick={(e) => handleSpaNav(e, '/blog')}
              className="text-xs font-semibold uppercase tracking-wider text-[#4a1122] hover:text-[#781934] transition-colors flex items-center gap-1"
            >
              <span>VIEW ALL ARTICLES</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </a>
          </div>

          <div className={`grid grid-cols-1 ${blogPosts.length <= 2 ? 'md:grid-cols-2 gap-8' : 'sm:grid-cols-2 lg:grid-cols-4 gap-6'} w-full`}>
            {blogPosts.map((post) => (
              <article
                key={post.id}
                className="group bg-[#faf7f2] rounded-2xl overflow-hidden border border-stone-200/90 hover:border-[#dfb15b] shadow-xs hover:shadow-lg transition-colors duration-300 flex flex-col justify-between"
              >
                <a
                  href={`/blog/${post.slug}`}
                  aria-label={`Read article: ${post.title}`}
                  onClick={(e) => handleSpaNav(e, `/blog/${post.slug}`)}
                  className="flex flex-col flex-1 justify-between cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4a1122] rounded-2xl"
                >
                  <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#24060d]">
                    <LazyImage
                      src={post.featuredImageUrl}
                      alt={post.title}
                      width={480}
                      height={270}
                      sizes="(max-width: 768px) 100vw, 480px"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
                      containerClassName="w-full h-full"
                    />
                    <div className="absolute top-3.5 left-3.5 z-10 bg-[#4a1122]/90 backdrop-blur-xs text-[#f7eedf] text-[10px] font-bold uppercase tracking-widest px-3 py-1 rounded-md border border-[#dfb15b]/40 shadow-xs">
                      {post.categoryName || 'FABRICS'}
                    </div>
                  </div>

                  <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 text-xs text-stone-600 font-semibold uppercase tracking-wider">
                        <span>{post.author || 'SRI FABRIC'}</span>
                        <span aria-hidden="true" className="text-stone-400">·</span>
                        <span>7 MIN READ</span>
                      </div>

                      <h3 className="font-serif font-bold text-lg sm:text-xl text-[#4a1122] group-hover:text-[#781934] transition-colors line-clamp-2 leading-snug">
                        {post.title}
                      </h3>
                      <p className="text-xs sm:text-sm text-stone-600 line-clamp-2 leading-relaxed">
                        {post.excerpt}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-stone-200/80 flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[#4a1122]">
                      <span className="group-hover:text-[#781934] transition-colors">Read Full Guide</span>
                      <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                    </div>
                  </div>
                </a>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ============================================================ */}
      {/* 9B. B2B TEXTILE WHOLESALE SURAT — AUTHORITY & CAPABILITIES   */}
      {/* ============================================================ */}
      <section className="bg-[#FAF7F2] py-20 px-4 sm:px-8 border-b border-stone-200">
        <div className="max-w-7xl mx-auto space-y-16">
          {/* Header */}
          <div className="max-w-3xl space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#4a1122]/5 border border-[#4a1122]/15 text-[#4a1122] rounded-full text-xs font-semibold uppercase tracking-[0.2em]">
              <span>Direct Mill Manufacturer & Wholesaler</span>
            </div>
            <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-bold text-[#4a1122] tracking-tight leading-[1.15]">
              Premier Fabric Wholesaler & Textile Manufacturer in Surat
            </h2>
            <p className="text-stone-600 text-sm sm:text-base leading-relaxed">
              Surat produces over 40% of India’s man-made and blended textiles. At SRI FABRIC, we stand at the nexus of heritage craftsmanship and modern high-speed rapier and Jacquard weaving. Supplying fashion houses, boutique retailers, garment exporters, and wholesale traders with certified luxury textiles directly from our Surat looms.
            </p>
          </div>

          {/* 3 Value Pillars */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="bg-white p-8 rounded-2xl border border-stone-200/90 shadow-xs space-y-4 hover:border-[#dfb15b] transition-colors">
              <div className="w-12 h-12 rounded-xl bg-[#4a1122] text-[#dfb15b] flex items-center justify-center font-bold text-lg font-serif">
                01
              </div>
              <h3 className="font-serif font-bold text-xl text-[#4a1122]">
                Ready-Stock & Made-to-Order
              </h3>
              <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">
                Maintain high-turnover retail inventory with our thousands of running meters in ready stock, or collaborate with our textile engineers to develop exclusive custom weaves, prints, and dye palettes tailored to your brand's seasonal collection.
              </p>
              <div className="pt-2 text-xs font-bold text-[#4a1122] uppercase tracking-wider flex items-center gap-1.5">
                <span>Flexible MOQs for Growing Brands</span>
              </div>
            </div>

            <div className="bg-white p-8 rounded-2xl border border-stone-200/90 shadow-xs space-y-4 hover:border-[#dfb15b] transition-colors">
              <div className="w-12 h-12 rounded-xl bg-[#4a1122] text-[#dfb15b] flex items-center justify-center font-bold text-lg font-serif">
                02
              </div>
              <h3 className="font-serif font-bold text-xl text-[#4a1122]">
                Industrial Digital Printing
              </h3>
              <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">
                Our cutting-edge Italian and Japanese digital textile printers achieve photo-realistic gradient precision (up to 2400 DPI) across pure Chinon, Organza, Georgette, and Dola Silk, with reactive and pigment inks certified zero-discharge.
              </p>
              <div className="pt-2 text-xs font-bold text-[#4a1122] uppercase tracking-wider flex items-center gap-1.5">
                <span>Colorfast & Wash-Durable Tested</span>
              </div>
            </div>

            <div className="bg-white p-8 rounded-2xl border border-stone-200/90 shadow-xs space-y-4 hover:border-[#dfb15b] transition-colors">
              <div className="w-12 h-12 rounded-xl bg-[#4a1122] text-[#dfb15b] flex items-center justify-center font-bold text-lg font-serif">
                03
              </div>
              <h3 className="font-serif font-bold text-xl text-[#4a1122]">
                Pan-India & Global Logistics
              </h3>
              <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">
                Direct road transport dispatches to Mumbai, Ahmedabad, Delhi NCR, Jaipur, Kolkata, and Bengaluru within 24 to 72 hours. Comprehensive international export packaging with complete phytosanitary and export documentation for worldwide buyers.
              </p>
              <div className="pt-2 text-xs font-bold text-[#4a1122] uppercase tracking-wider flex items-center gap-1.5">
                <span>Doorstep Transport & Port Clearance</span>
              </div>
            </div>
          </div>

          {/* Sourcing Hubs Link Bar */}
          <div className="bg-white p-6 sm:p-8 rounded-2xl border border-[#dfb15b]/40 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <span className="text-[#4a1122] text-xs font-bold uppercase tracking-[0.2em]">Strategic B2B Sourcing Hubs</span>
                <h3 className="font-serif text-2xl font-bold text-[#4a1122]">Explore Regional Wholesale Textile Supply</h3>
              </div>
              <a
                href="/contact"
                onClick={(e) => handleSpaNav(e, '/contact')}
                className="self-start sm:self-auto px-5 py-2.5 bg-[#4a1122] text-[#f7eedf] text-xs font-bold uppercase tracking-wider rounded-lg hover:bg-[#781934] transition-colors shrink-0 inline-block"
              >
                Request Swatches & Price List
              </a>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2">
              <a
                href="/locations/surat"
                onClick={(e) => handleSpaNav(e, '/locations/surat')}
                className="block p-3 text-left bg-[#FAF7F2] rounded-xl hover:bg-[#4a1122] hover:text-[#f7eedf] transition-colors group border border-stone-200 cursor-pointer"
              >
                <div className="text-xs font-bold text-[#4a1122] group-hover:text-white">Surat Head Mill</div>
                <div className="text-[11px] text-stone-600 group-hover:text-stone-200">Ring Road Market Hub</div>
              </a>
              <a
                href="/locations/mumbai"
                onClick={(e) => handleSpaNav(e, '/locations/mumbai')}
                className="block p-3 text-left bg-[#FAF7F2] rounded-xl hover:bg-[#4a1122] hover:text-[#f7eedf] transition-colors group border border-stone-200 cursor-pointer"
              >
                <div className="text-xs font-bold text-[#4a1122] group-hover:text-white">Mumbai Couture</div>
                <div className="text-[11px] text-stone-600 group-hover:text-stone-200">24-Hr Express Dispatch</div>
              </a>
              <a
                href="/locations/delhi"
                onClick={(e) => handleSpaNav(e, '/locations/delhi')}
                className="block p-3 text-left bg-[#FAF7F2] rounded-xl hover:bg-[#4a1122] hover:text-[#f7eedf] transition-colors group border border-stone-200 cursor-pointer"
              >
                <div className="text-xs font-bold text-[#4a1122] group-hover:text-white">Delhi NCR Boutiques</div>
                <div className="text-[11px] text-stone-600 group-hover:text-stone-200">Chandni Chowk & Okhla</div>
              </a>
              <a
                href="/locations/jaipur"
                onClick={(e) => handleSpaNav(e, '/locations/jaipur')}
                className="block p-3 text-left bg-[#FAF7F2] rounded-xl hover:bg-[#4a1122] hover:text-[#f7eedf] transition-colors group border border-stone-200 cursor-pointer"
              >
                <div className="text-xs font-bold text-[#4a1122] group-hover:text-white">Jaipur Ethnic Wear</div>
                <div className="text-[11px] text-stone-600 group-hover:text-stone-200">Block & Festive Bases</div>
              </a>
            </div>
          </div>

          {/* Interactive FAQ Accordion */}
          <div className="space-y-6 pt-4">
            <div className="text-center max-w-2xl mx-auto space-y-2">
              <span className="text-[#4a1122] text-xs font-semibold uppercase tracking-[0.25em]">
                FREQUENTLY ASKED QUESTIONS
              </span>
              <h2 className="font-serif text-3xl font-bold text-[#4a1122]">
                Wholesale Textile Procurement & Mill Inquiries
              </h2>
              <p className="text-xs sm:text-sm text-stone-600">
                Transparent answers for garment manufacturers, boutique retailers, and international textile importers.
              </p>
            </div>

            <div className="max-w-4xl mx-auto divide-y divide-stone-200 border border-stone-200 bg-white rounded-2xl shadow-xs overflow-hidden">
              {homeFaqs.map((faq, idx) => {
                const isOpen = openFaqIndex === idx;
                return (
                  <div key={idx} className="transition-colors">
                    <button
                      onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                      className="w-full py-5 px-6 sm:px-8 text-left flex items-center justify-between gap-4 hover:bg-stone-50/80 transition-colors"
                      aria-expanded={isOpen}
                    >
                      <span className="font-serif text-base sm:text-lg font-bold text-[#4a1122]">
                        {faq.q}
                      </span>
                      <span className="text-[#4a1122] shrink-0 p-1 rounded-full bg-stone-100">
                        {isOpen ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                      </span>
                    </button>
                    {isOpen && (
                      <div className="px-6 sm:px-8 pb-6 pt-1 text-xs sm:text-sm text-stone-600 leading-relaxed bg-stone-50/30">
                        {faq.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* ============================================================ */}
      {/* 10. NEWSLETTER STRIP (Stay Updated)                           */}
      {/* ============================================================ */}
      <section className="bg-[#2a0610] text-[#f7eedf] py-14 px-4 sm:px-8 border-b border-[#dfb15b]/20">
        <div className="max-w-4xl mx-auto text-center space-y-4">
          <span className="text-[#dfb15b] text-xs font-semibold uppercase tracking-[0.25em]">
            STAY UPDATED
          </span>
          <h2 className="font-serif text-3xl font-bold text-white">
            Get the Latest Fabrics & Catalogues
          </h2>
          <p className="text-xs sm:text-sm text-white/70 max-w-lg mx-auto">
            Subscribe to our newsletter for new seasonal arrivals, swatch books, and international textile export updates.
          </p>

          <form onSubmit={handleNewsletterSubmit} className="max-w-md mx-auto pt-2 flex flex-col sm:flex-row gap-2">
            <input
              type="email"
              required
              aria-label="Business email address"
              value={newsletterEmail}
              onChange={(e) => setNewsletterEmail(e.target.value)}
              placeholder="Enter your business email address"
              className="flex-1 bg-white text-stone-900 placeholder-stone-500 px-4 py-3 rounded text-xs focus:outline-none focus:ring-2 focus:ring-[#dfb15b]"
            />
            <button
              type="submit"
              disabled={newsletterStatus === 'loading'}
              className="px-6 py-3 bg-[#dfb15b] hover:bg-[#ebd08f] text-[#24060d] text-xs font-bold uppercase tracking-wider rounded transition-colors flex items-center justify-center gap-1 shrink-0"
            >
              <span>SUBSCRIBE</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </form>

          {newsletterStatus === 'success' && (
            <p className="text-xs text-emerald-300 font-medium">{newsletterMsg}</p>
          )}
          {newsletterStatus === 'error' && (
            <p className="text-xs text-red-300 font-medium">{newsletterMsg}</p>
          )}
        </div>
      </section>

      {/* ============================================================ */}
      {/* BRAND SIGNATURE BANNER — SRI FABRICS                         */}
      {/* ============================================================ */}
      <section className="w-full bg-[#2f040f] overflow-hidden border-0">
        <div className="w-full max-w-[2171px] mx-auto">
          <LazyImage
            src="/sri2.webp"
            fallbackSrc="/sri2.png"
            alt="SRI FABRICS — Fabrics For A Brighter Tomorrow"
            width={2171}
            height={724}
            className="w-full h-auto block object-contain border-0 outline-none"
            containerClassName="w-full"
            showSkeleton={false}
          />
        </div>
      </section>

      {/* ============================================================ */}
      {/* 11. NEED ASSISTANCE? CTA STRIP (Matching reference)           */}
      {/* ============================================================ */}
      <section className="bg-[#120306] text-white py-10 px-4 sm:px-8 border-b border-white/10">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Left CTA */}
          <div className="lg:col-span-5 space-y-3">
            <h3 className="font-serif text-2xl font-bold text-white">Need Assistance?</h3>
            <p className="text-xs text-white/70">
              Our textile technical advisory team is here to help you source or develop the perfect fabric.
            </p>
            <div className="pt-1">
              <a
                href="/contact"
                onClick={(e) => handleSpaNav(e, '/contact')}
                className="inline-flex px-6 py-2.5 bg-[#dfb15b] hover:bg-[#ebd08f] text-[#24060d] text-xs font-bold uppercase tracking-wider rounded transition-colors items-center gap-1.5"
              >
                <span>CONTACT US</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>

          {/* Right Direct Info Box */}
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-6 pt-4 lg:pt-0 lg:border-l lg:border-white/10 lg:pl-8">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#dfb15b]/20 flex items-center justify-center shrink-0">
                <Phone className="w-4 h-4 text-[#dfb15b]" />
              </div>
              <div className="text-xs">
                <p className="text-white/75">Call / WhatsApp</p>
                <a href="tel:+919875198837" className="font-semibold text-white hover:text-[#dfb15b] transition-colors">
                  +91 98751 98837
                </a>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#dfb15b]/20 flex items-center justify-center shrink-0">
                <Mail className="w-4 h-4 text-[#dfb15b]" />
              </div>
              <div className="text-xs">
                <p className="text-white/75">Email Us</p>
                <p className="font-semibold text-white break-all">info@srifabrics.com</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#dfb15b]/20 flex items-center justify-center shrink-0">
                <MapPin className="w-4 h-4 text-[#dfb15b]" />
              </div>
              <div className="text-xs">
                <p className="text-white/75">Visit Mill</p>
                <p className="font-semibold text-white">Surat, Gujarat, India</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Video Modal */}
      {isVideoModalOpen && (
        <div role="dialog" aria-modal="true" aria-labelledby="mill-video-modal-title" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="relative w-full max-w-3xl bg-[#1c050d] rounded-xl overflow-hidden border border-[#dfb15b]/50 shadow-2xl p-6">
            <div className="flex items-center justify-between pb-4 border-b border-white/10 text-white">
              <h3 id="mill-video-modal-title" className="font-serif text-lg font-bold text-[#dfb15b]">SRI Fabrics Manufacturing Floor Film</h3>
              <button
                type="button"
                onClick={() => setIsVideoModalOpen(false)}
                aria-label="Close video modal"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center text-white/80 hover:text-white cursor-pointer rounded-lg"
              >
                ✕
              </button>
            </div>
            <div className="py-8 text-center space-y-4">
              <div className="w-20 h-20 rounded-full bg-[#dfb15b]/20 border border-[#dfb15b] flex items-center justify-center mx-auto text-[#dfb15b]">
                <Play className="w-8 h-8 fill-current" />
              </div>
              <h4 className="font-serif text-xl font-bold text-white">High-Speed Electronic Jacquard Looms in Operation</h4>
              <p className="text-xs text-stone-300 max-w-lg mx-auto">
                Our Surat manufacturing floor integrates high-precision European rapier looms weaving continuous filament mulberry silk and pure chinons with zero-tension sensors.
              </p>
              <button
                onClick={() => {
                  setIsVideoModalOpen(false);
                  onNavigate('/manufacturing');
                }}
                className="px-6 py-2.5 bg-[#dfb15b] text-[#24060d] text-xs font-bold uppercase tracking-wider rounded"
              >
                EXPLORE FULL MANUFACTURING PROCESS
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
