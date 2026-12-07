import React, { useState, useEffect, useMemo } from 'react';
import { Fabric } from '../types/index.ts';
import { FabricCard } from '../components/FabricCard.tsx';
import {
  Search,
  Minus,
  Plus,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import {
  SHOP_CHECKBOX_CATEGORIES,
  SHOP_COLORS,
  fabricMatchesCategory,
  fabricMatchesColor,
  getFabricSegment,
  resolveCategorySlug,
  scoreFabricSearchMatch,
} from '../utils/shopData.ts';

export type CollectionType = 'all' | 'saree' | 'fabric' | 'top-dupatta';

interface CatalogueViewProps {
  collectionType?: CollectionType;
  initialCategory?: string;
  initialSearch?: string;
  initialFabricType?: string;
  onViewFabric: (slug: string) => void;
  onRequestEnquiry: (fabricName?: string) => void;
  onNavigate?: (path: string) => void;
}

export const CatalogueView: React.FC<CatalogueViewProps> = ({
  collectionType = 'all',
  initialCategory,
  initialSearch = '',
  onViewFabric,
  onRequestEnquiry,
  onNavigate,
}) => {
  const [fabrics, setFabrics] = useState<Fabric[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeType, setActiveType] = useState<CollectionType>(collectionType);

  // Search input state
  const [search, setSearch] = useState(initialSearch);

  // Collapsible Accordion States
  const [isCategoryOpen, setIsCategoryOpen] = useState(true);
  const [isColorOpen, setIsColorOpen] = useState(true);

  // Active Filter States (Pattern/Category & Color Palette)
  const [selectedCategories, setSelectedCategories] = useState<string[]>(() => {
    const resolved = resolveCategorySlug(initialCategory);
    return resolved ? [resolved] : [];
  });
  const [selectedColors, setSelectedColors] = useState<string[]>([]);

  // Toolbar States
  const [sortBy, setSortBy] = useState<string>('newness');
  const [itemsPerPage, setItemsPerPage] = useState<number | 'all'>(24);
  const [currentPage, setCurrentPage] = useState<number>(1);

  // Mobile Filter Drawer Toggle
  const [isMobileFiltersOpen, setIsMobileFiltersOpen] = useState(false);

  // Sync collectionType prop changes
  useEffect(() => {
    setActiveType(collectionType);
    setCurrentPage(1);
  }, [collectionType]);

  // Sync initialSearch prop changes (including clearing back to empty string)
  useEffect(() => {
    setSearch(initialSearch || '');
    setCurrentPage(1);
  }, [initialSearch]);

  // Sync initialCategory URL parameter changes
  useEffect(() => {
    if (initialCategory) {
      const resolved = resolveCategorySlug(initialCategory);
      setSelectedCategories(resolved ? [resolved] : []);
      setCurrentPage(1);
    } else {
      setSelectedCategories([]);
    }
  }, [initialCategory]);

  // Fetch Full Active Catalogue on Mount
  useEffect(() => {
    setLoading(true);
    fetch('/api/fabrics')
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) {
          setFabrics(data);
        }
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  const pageTitle =
    activeType === 'fabric'
      ? 'FABRIC YARDAGES'
      : activeType === 'top-dupatta'
      ? 'TOP + DUPATTA'
      : activeType === 'saree'
      ? 'SAREES'
      : search.trim()
      ? 'SEARCH RESULTS'
      : 'ALL PRODUCTS & FABRICS';

  const breadcrumbLabel =
    activeType === 'fabric'
      ? 'Fabric'
      : activeType === 'top-dupatta'
      ? 'Top + Dupatta'
      : activeType === 'saree'
      ? 'Sarees'
      : 'All Catalogue';

  // Toggle Category Checkbox
  const toggleCategory = (catId: string) => {
    setSelectedCategories((prev) =>
      prev.includes(catId) ? prev.filter((id) => id !== catId) : [...prev, catId]
    );
    setCurrentPage(1);
  };

  // Toggle Color Checkbox
  const toggleColor = (colorId: string) => {
    setSelectedColors((prev) =>
      prev.includes(colorId) ? prev.filter((c) => c !== colorId) : [...prev, colorId]
    );
    setCurrentPage(1);
  };

  // Clear Search only
  const clearSearch = () => {
    setSearch('');
    setCurrentPage(1);
    if (typeof window !== 'undefined' && window.location.pathname === '/search') {
      const nextUrl = activeType !== 'all' ? `/search?type=${activeType}` : '/search';
      window.history.replaceState({}, '', nextUrl);
    }
  };

  // Reset / Clear All Filters
  const clearAllFilters = () => {
    setSearch('');
    setSelectedCategories([]);
    setSelectedColors([]);
    setCurrentPage(1);
    if (typeof window !== 'undefined' && window.location.search) {
      window.history.replaceState({}, '', window.location.pathname);
    }
  };

  const hasActiveFilters =
    search.trim() !== '' ||
    selectedCategories.length > 0 ||
    selectedColors.length > 0;

  // Precompute segment counts across the entire loaded catalogue (and matching search when active)
  const counts = useMemo(() => {
    let saree = 0;
    let fabric = 0;
    let topDupatta = 0;
    fabrics.forEach((f) => {
      const seg = getFabricSegment(f);
      if (seg === 'saree') saree++;
      else if (seg === 'top-dupatta') topDupatta++;
      else fabric++;
    });
    return {
      all: fabrics.length,
      saree,
      fabric,
      topDupatta,
    };
  }, [fabrics]);

  // Base pool filtered by active segment + search (used for accurate live sidebar facet counts)
  const segmentAndSearchPool = useMemo(() => {
    return fabrics.filter((fabric) => {
      const seg = getFabricSegment(fabric);
      if (activeType !== 'all' && seg !== activeType) return false;
      if (search.trim() && scoreFabricSearchMatch(fabric, search) === 0) return false;
      return true;
    });
  }, [fabrics, activeType, search]);

  // Dynamic facet counts for Category & Color filters
  const categoryFacetCounts = useMemo(() => {
    const map: Record<string, number> = {};
    const colorFilteredPool =
      selectedColors.length > 0
        ? segmentAndSearchPool.filter((f) => selectedColors.some((c) => fabricMatchesColor(f, c)))
        : segmentAndSearchPool;

    for (const cat of SHOP_CHECKBOX_CATEGORIES) {
      map[cat.id] = colorFilteredPool.filter((f) => fabricMatchesCategory(f, cat.id)).length;
    }
    return map;
  }, [segmentAndSearchPool, selectedColors]);

  const colorFacetCounts = useMemo(() => {
    const map: Record<string, number> = {};
    const catFilteredPool =
      selectedCategories.length > 0
        ? segmentAndSearchPool.filter((f) =>
            selectedCategories.some((c) => fabricMatchesCategory(f, c))
          )
        : segmentAndSearchPool;

    for (const col of SHOP_COLORS) {
      map[col.id] = catFilteredPool.filter((f) => fabricMatchesColor(f, col.id)).length;
    }
    return map;
  }, [segmentAndSearchPool, selectedCategories]);

  // Cross-segment matches for smart recovery when scoped search/filter yields 0
  const allCollectionMatchesCount = useMemo(() => {
    if (activeType === 'all') return 0;
    return fabrics.filter((fabric) => {
      if (search.trim() && scoreFabricSearchMatch(fabric, search) === 0) return false;
      if (
        selectedCategories.length > 0 &&
        !selectedCategories.some((catId) => fabricMatchesCategory(fabric, catId))
      ) {
        return false;
      }
      if (
        selectedColors.length > 0 &&
        !selectedColors.some((colorId) => fabricMatchesColor(fabric, colorId))
      ) {
        return false;
      }
      return true;
    }).length;
  }, [fabrics, activeType, search, selectedCategories, selectedColors]);

  // Filtered & Sorted Fabrics
  const filteredFabrics = useMemo(() => {
    const hasQuery = search.trim().length > 0;

    const scored = fabrics
      .map((fabric) => {
        const seg = getFabricSegment(fabric);

        // 0. Segment filter
        if (activeType !== 'all' && seg !== activeType) return null;

        // 1. Smart Multi-Token & Synonym Text Search with Relevance Score
        const score = hasQuery ? scoreFabricSearchMatch(fabric, search) : 1;
        if (score === 0) return null;

        // 2. Category / Pattern Checkboxes
        if (selectedCategories.length > 0) {
          const matchAnyCategory = selectedCategories.some((catId) =>
            fabricMatchesCategory(fabric, catId)
          );
          if (!matchAnyCategory) return null;
        }

        // 3. Color Palette Checkboxes
        if (selectedColors.length > 0) {
          const matchAnyColor = selectedColors.some((colorId) =>
            fabricMatchesColor(fabric, colorId)
          );
          if (!matchAnyColor) return null;
        }

        return { fabric, score };
      })
      .filter((entry): entry is { fabric: Fabric; score: number } => entry !== null);

    scored.sort((a, b) => {
      if (sortBy === 'name-asc') {
        return a.fabric.name.localeCompare(b.fabric.name);
      }
      if (sortBy === 'name-desc') {
        return b.fabric.name.localeCompare(a.fabric.name);
      }
      // When actively searching, rank by highest relevance first, then catalog order
      if (hasQuery && b.score !== a.score) {
        return b.score - a.score;
      }
      return a.fabric.id - b.fabric.id;
    });

    return scored.map((entry) => entry.fabric);
  }, [fabrics, activeType, search, selectedCategories, selectedColors, sortBy]);

  // Pagination calculation with automatic safety clamp
  const totalItems = filteredFabrics.length;
  const perPageNumber = itemsPerPage === 'all' ? totalItems || 1 : itemsPerPage;
  const totalPages = Math.max(1, Math.ceil(totalItems / perPageNumber));
  const safeCurrentPage = Math.min(currentPage, totalPages);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(1);
    }
  }, [currentPage, totalPages]);

  const paginatedFabrics = useMemo(() => {
    if (itemsPerPage === 'all') return filteredFabrics;
    const startIndex = (safeCurrentPage - 1) * perPageNumber;
    return filteredFabrics.slice(startIndex, startIndex + perPageNumber);
  }, [filteredFabrics, safeCurrentPage, perPageNumber, itemsPerPage]);

  return (
    <div className="bg-[#fcfcfc] min-h-screen text-stone-900 pb-20">
      {/* ============================================================ */}
      {/* 1. TOP TITLE & BREADCRUMB HEADER                             */}
      {/* ============================================================ */}
      <section className="bg-white border-b border-stone-200">
        <div className="max-w-[1660px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-10 py-6 sm:py-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-stone-950 uppercase">
              {pageTitle}
            </h1>
          </div>

          {/* Breadcrumb Navigation */}
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-stone-600">
            <a
              href="/"
              onClick={(e) => {
                if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0) {
                  e.preventDefault();
                  if (onNavigate) onNavigate('/');
                  else window.location.href = '/';
                }
              }}
              className="hover:text-stone-900 transition-colors cursor-pointer py-1"
            >
              Home
            </a>
            <span aria-hidden="true" className="text-stone-400 font-bold">›</span>
            <span className="text-stone-900 font-semibold">{breadcrumbLabel}</span>
          </nav>
        </div>
      </section>

      {/* Mobile Filter Toggle Button */}
      <div className="lg:hidden max-w-[1660px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-10 pt-4 flex items-center justify-between">
        <button
          type="button"
          onClick={() => setIsMobileFiltersOpen(!isMobileFiltersOpen)}
          aria-expanded={isMobileFiltersOpen}
          className="px-4 py-2.5 min-h-[44px] bg-stone-900 text-white text-xs font-bold uppercase tracking-wider flex items-center gap-2 shadow-xs cursor-pointer"
        >
          <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
          <span>
            {isMobileFiltersOpen
              ? 'Close Filters'
              : `Filter Products${hasActiveFilters ? ` (${selectedCategories.length + selectedColors.length + (search.trim() ? 1 : 0)})` : ''}`}
          </span>
        </button>

        <span className="text-xs text-stone-600 font-medium">
          {totalItems} Results
        </span>
      </div>

      {/* ============================================================ */}
      {/* 2. MAIN SHOP CONTENT AREA (Max width 1660px, 4-col desktop)  */}
      {/* ============================================================ */}
      <div className="max-w-[1660px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-10 py-6 sm:py-8">
        <div className="flex flex-col lg:flex-row gap-6 lg:gap-7 xl:gap-8 items-start">
          {/* ---------------------------------------------------------- */}
          {/* LEFT SIDEBAR: FILTERS PANEL (Optimized 230–245px width)    */}
          {/* ---------------------------------------------------------- */}
          <aside
            className={`w-full lg:w-[230px] xl:w-[245px] shrink-0 space-y-3.5 ${
              isMobileFiltersOpen ? 'block' : 'hidden lg:block'
            }`}
          >
            {/* Search Box in Filter Sidebar */}
            <div className="border border-stone-200 bg-white p-3 shadow-2xs">
              <div className="relative">
                <input
                  type="text"
                  aria-label={`Search ${pageTitle.toLowerCase()}`}
                  placeholder={`Search ${pageTitle.toLowerCase()}...`}
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="w-full bg-[#f9f9f9] border border-stone-300 text-xs px-2.5 py-2 pr-8 text-stone-800 placeholder-stone-500 focus:outline-none focus:border-stone-900"
                />
                {search ? (
                  <button
                    type="button"
                    onClick={clearSearch}
                    aria-label="Clear search"
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-stone-500 hover:text-stone-900 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                ) : (
                  <Search
                    className="w-3.5 h-3.5 text-stone-500 absolute right-2.5 top-2.5 pointer-events-none"
                    aria-hidden="true"
                  />
                )}
              </div>
            </div>

            {/* Box 1: YOU'VE SELECTED (Shown when filters are active) */}
            {hasActiveFilters && (
              <div className="border border-stone-200 bg-white p-3 space-y-2.5 shadow-2xs">
                <h2 className="text-xs font-bold uppercase tracking-wider text-stone-900">
                  YOU'VE SELECTED
                </h2>

                <div className="space-y-1.5 text-xs text-stone-700">
                  {/* Category chips */}
                  {selectedCategories.map((catId) => {
                    const catObj = SHOP_CHECKBOX_CATEGORIES.find((c) => c.id === catId);
                    return (
                      <button
                        type="button"
                        key={catId}
                        onClick={() => toggleCategory(catId)}
                        aria-label={`Remove ${catObj?.name || catId} filter`}
                        className="w-full flex items-center gap-1.5 cursor-pointer hover:text-stone-950 group text-left py-0.5"
                      >
                        <span
                          aria-hidden="true"
                          className="w-3.5 h-3.5 rounded-full border border-stone-500 flex items-center justify-center text-[10px] text-stone-600 group-hover:border-stone-900 group-hover:text-stone-900 shrink-0"
                        >
                          ×
                        </span>
                        <span className="truncate">{catObj?.name || catId}</span>
                      </button>
                    );
                  })}

                  {/* Color chips */}
                  {selectedColors.map((colorId) => {
                    const colorObj = SHOP_COLORS.find((c) => c.id === colorId);
                    return (
                      <button
                        type="button"
                        key={colorId}
                        onClick={() => toggleColor(colorId)}
                        aria-label={`Remove ${colorObj?.name || colorId} color filter`}
                        className="w-full flex items-center gap-1.5 cursor-pointer hover:text-stone-950 group text-left py-0.5"
                      >
                        <span
                          aria-hidden="true"
                          className="w-3.5 h-3.5 rounded-full border border-stone-500 flex items-center justify-center text-[10px] text-stone-600 group-hover:border-stone-900 group-hover:text-stone-900 shrink-0"
                        >
                          ×
                        </span>
                        <span className="truncate">{colorObj?.name || colorId}</span>
                      </button>
                    );
                  })}

                  {/* Search query chip */}
                  {search.trim() && (
                    <button
                      type="button"
                      onClick={clearSearch}
                      aria-label={`Remove search query ${search.trim()}`}
                      className="w-full flex items-center gap-1.5 cursor-pointer hover:text-stone-950 group text-left py-0.5"
                    >
                      <span
                        aria-hidden="true"
                        className="w-3.5 h-3.5 rounded-full border border-stone-500 flex items-center justify-center text-[10px] text-stone-600 group-hover:border-stone-900 group-hover:text-stone-900 shrink-0"
                      >
                        ×
                      </span>
                      <span className="truncate">&ldquo;{search.trim()}&rdquo;</span>
                    </button>
                  )}
                </div>

                {/* Solid Black CLEAR ALL Button */}
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="w-full mt-1.5 py-2 bg-[#141414] hover:bg-black text-white text-[11px] font-bold uppercase tracking-wider transition-colors cursor-pointer text-center"
                >
                  CLEAR ALL
                </button>
              </div>
            )}

            {/* Box 2: DESIGN & PRINT STYLE (Checkbox list with live counts) */}
            <div className="border border-stone-200 bg-white p-3 sm:p-3.5 shadow-2xs">
              <button
                type="button"
                onClick={() => setIsCategoryOpen(!isCategoryOpen)}
                aria-expanded={isCategoryOpen}
                className="w-full flex items-center justify-between cursor-pointer select-none text-left"
              >
                <h2 className="text-xs font-bold uppercase tracking-wider text-stone-900">
                  DESIGN &amp; STYLE
                </h2>
                <span className="text-stone-600 hover:text-stone-900" aria-hidden="true">
                  {isCategoryOpen ? <Minus className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                </span>
              </button>

              {isCategoryOpen && (
                <div className="pt-3 space-y-2">
                  {SHOP_CHECKBOX_CATEGORIES.map((cat) => {
                    const isChecked = selectedCategories.includes(cat.id);
                    const matchCount = categoryFacetCounts[cat.id] ?? 0;
                    return (
                      <label
                        key={cat.id}
                        className={`flex items-center justify-between gap-2 text-xs cursor-pointer select-none group py-0.5 ${
                          matchCount === 0 && !isChecked
                            ? 'text-stone-400'
                            : 'text-stone-700 hover:text-stone-950'
                        }`}
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => toggleCategory(cat.id)}
                            className="sr-only peer"
                          />
                          <span
                            aria-hidden="true"
                            className={`w-3.5 h-3.5 border transition-colors flex items-center justify-center shrink-0 peer-focus-visible:ring-2 peer-focus-visible:ring-stone-900 ${
                              isChecked
                                ? 'bg-stone-900 border-stone-900 text-white'
                                : 'bg-white border-stone-400 group-hover:border-stone-600'
                            }`}
                          >
                            {isChecked && <span className="w-1.5 h-1.5 bg-white block" />}
                          </span>
                          <span className="leading-tight truncate">{cat.name}</span>
                        </span>
                        <span className="text-[11px] text-stone-400 shrink-0 tabular-nums">
                          ({matchCount})
                        </span>
                      </label>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Box 3: COLOR PALETTE (Swatches + Checkbox list with live counts) */}
            <div className="border border-stone-200 bg-white p-3 sm:p-3.5 shadow-2xs">
              <button
                type="button"
                onClick={() => setIsColorOpen(!isColorOpen)}
                aria-expanded={isColorOpen}
                className="w-full flex items-center justify-between cursor-pointer select-none text-left"
              >
                <h2 className="text-xs font-bold uppercase tracking-wider text-stone-900">
                  COLOR PALETTE
                </h2>
                <span className="text-stone-600 hover:text-stone-900" aria-hidden="true">
                  {isColorOpen ? <Minus className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                </span>
              </button>

              {isColorOpen && (
                <div className="pt-3 space-y-2 text-xs">
                  {SHOP_COLORS.map((color) => {
                    const active = selectedColors.includes(color.id);
                    const matchCount = colorFacetCounts[color.id] ?? 0;
                    return (
                      <label
                        key={color.id}
                        className={`flex items-center justify-between gap-2 cursor-pointer select-none group py-0.5 ${
                          matchCount === 0 && !active
                            ? 'text-stone-400'
                            : 'text-stone-700 hover:text-stone-950'
                        }`}
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          <input
                            type="checkbox"
                            checked={active}
                            onChange={() => toggleColor(color.id)}
                            className="sr-only peer"
                          />
                          <span
                            aria-hidden="true"
                            className={`w-3.5 h-3.5 border transition-colors flex items-center justify-center shrink-0 peer-focus-visible:ring-2 peer-focus-visible:ring-stone-900 ${
                              active
                                ? 'bg-stone-900 border-stone-900 text-white'
                                : 'bg-white border-stone-400 group-hover:border-stone-600'
                            }`}
                          >
                            {active && <span className="w-1.5 h-1.5 bg-white block" />}
                          </span>
                          <span
                            aria-hidden="true"
                            className={`w-3 h-3 rounded-full shrink-0 ${
                              color.border ? 'border border-stone-300' : ''
                            }`}
                            style={{ backgroundColor: color.hex }}
                          />
                          <span className="leading-tight truncate">{color.name}</span>
                        </span>
                        <span className="text-[11px] text-stone-400 shrink-0 tabular-nums">
                          ({matchCount})
                        </span>
                      </label>
                    );
                  })}
                </div>
              )}
            </div>
          </aside>

          {/* ---------------------------------------------------------- */}
          {/* RIGHT COLUMN: TOOLBAR & 4-COLUMN PRODUCT GRID              */}
          {/* ---------------------------------------------------------- */}
          <div className="flex-1 min-w-0 w-full space-y-4">
            {/* Scope Filter Segment Tabs (All | Sarees | Fabrics | Top + Dupatta) */}
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 bg-white p-2.5 sm:p-3 border border-stone-200 shadow-2xs">
              <span className="text-[11px] font-bold text-stone-600 uppercase tracking-wider mr-1 sm:mr-2">
                Category:
              </span>
              <button
                type="button"
                onClick={() => {
                  setActiveType('all');
                  setCurrentPage(1);
                }}
                className={`px-3 py-1.5 rounded text-xs font-semibold tracking-wide transition-all cursor-pointer ${
                  activeType === 'all'
                    ? 'bg-[#4a1122] text-[#f7eedf] shadow-xs'
                    : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                }`}
              >
                All Products ({counts.all})
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveType('saree');
                  setCurrentPage(1);
                }}
                className={`px-3 py-1.5 rounded text-xs font-semibold tracking-wide transition-all cursor-pointer ${
                  activeType === 'saree'
                    ? 'bg-[#4a1122] text-[#f7eedf] shadow-xs'
                    : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                }`}
              >
                Sarees ({counts.saree})
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveType('fabric');
                  setCurrentPage(1);
                }}
                className={`px-3 py-1.5 rounded text-xs font-semibold tracking-wide transition-all cursor-pointer ${
                  activeType === 'fabric'
                    ? 'bg-[#4a1122] text-[#f7eedf] shadow-xs'
                    : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                }`}
              >
                Fabric Yardages ({counts.fabric})
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveType('top-dupatta');
                  setCurrentPage(1);
                }}
                className={`px-3 py-1.5 rounded text-xs font-semibold tracking-wide transition-all cursor-pointer ${
                  activeType === 'top-dupatta'
                    ? 'bg-[#4a1122] text-[#f7eedf] shadow-xs'
                    : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                }`}
              >
                Top + Dupatta Sets ({counts.topDupatta})
              </button>
            </div>

            {/* Active Search Banner */}
            {search.trim() && (
              <div className="p-3 bg-amber-50 border border-amber-200 rounded text-xs text-amber-950 flex flex-wrap items-center justify-between gap-3 shadow-2xs">
                <div className="flex items-center gap-2">
                  <Search className="w-4 h-4 text-[#4a1122] shrink-0" />
                  <span>
                    Results for <strong className="text-[#4a1122]">&ldquo;{search.trim()}&rdquo;</strong> — found{' '}
                    <strong>{totalItems}</strong> matching {totalItems === 1 ? 'product' : 'products'} in{' '}
                    <strong>
                      {activeType === 'all'
                        ? 'All Collections'
                        : activeType === 'saree'
                        ? 'Sarees'
                        : activeType === 'fabric'
                        ? 'Fabric Yardages'
                        : 'Top + Dupatta Sets'}
                    </strong>
                    .
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {activeType !== 'all' && allCollectionMatchesCount > totalItems && (
                    <button
                      type="button"
                      onClick={() => {
                        setActiveType('all');
                        setCurrentPage(1);
                      }}
                      className="px-2.5 py-1 bg-[#4a1122] hover:bg-[#6a1a32] text-[#f7eedf] rounded text-[11px] font-semibold cursor-pointer"
                    >
                      View all {allCollectionMatchesCount} in All Products
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={clearSearch}
                    className="px-2.5 py-1 bg-white hover:bg-amber-100 border border-amber-300 rounded text-[11px] font-semibold text-[#4a1122] cursor-pointer"
                  >
                    Clear Search ×
                  </button>
                </div>
              </div>
            )}

            {/* Top Toolbar Controls */}
            <div className="w-full bg-white px-4 py-3 sm:px-5 border border-stone-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-stone-700 shadow-2xs">
              <div className="flex items-center gap-4 sm:gap-6 flex-wrap">
                <span className="font-bold text-stone-900 uppercase tracking-wider text-xs">
                  {totalItems} RESULTS
                </span>

                <div className="h-3.5 w-px bg-stone-200 hidden sm:block" />

                <div className="flex items-center gap-1.5 font-medium">
                  <span className="text-stone-600">View</span>
                  {[24, 48, 'All'].map((val) => {
                    const isSelected =
                      val === 'All' ? itemsPerPage === 'all' : itemsPerPage === val;
                    return (
                      <button
                        key={String(val)}
                        type="button"
                        onClick={() => {
                          setItemsPerPage(val === 'All' ? 'all' : (val as number));
                          setCurrentPage(1);
                        }}
                        aria-pressed={isSelected}
                        className={`px-2 py-1 min-h-[32px] rounded text-xs transition-colors cursor-pointer ${
                          isSelected
                            ? 'font-bold text-stone-950 underline underline-offset-4'
                            : 'text-stone-600 hover:text-stone-900'
                        }`}
                      >
                        {val}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center gap-2 self-end sm:self-auto">
                <label
                  htmlFor="catalogue-sort-select"
                  className="text-stone-600 font-medium hidden md:inline text-xs"
                >
                  Sort:
                </label>
                <div className="relative">
                  <select
                    id="catalogue-sort-select"
                    aria-label="Sort products"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="appearance-none bg-stone-50/60 hover:bg-stone-50 border border-stone-300 hover:border-stone-500 py-1.5 pl-3 pr-8 text-xs text-stone-800 rounded-none focus:outline-none focus:border-stone-900 cursor-pointer transition-colors"
                  >
                    <option value="newness">
                      {search.trim() ? 'Sort by relevance' : 'Sort by newness'}
                    </option>
                    <option value="name-asc">Sort by name: A to Z</option>
                    <option value="name-desc">Sort by name: Z to A</option>
                  </select>
                  <ChevronDown
                    className="w-3.5 h-3.5 text-stone-600 absolute right-2.5 top-2.5 pointer-events-none"
                    aria-hidden="true"
                  />
                </div>
              </div>
            </div>

            {/* Responsive 4-Column Product Grid */}
            {loading ? (
              <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-3 min-[1380px]:grid-cols-4 gap-3.5 sm:gap-4 md:gap-5 lg:gap-6">
                {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                  <div key={i} className="space-y-2.5">
                    <div className="bg-stone-200 aspect-[3/4] w-full" />
                    <div className="h-4 bg-stone-200 w-3/4" />
                  </div>
                ))}
              </div>
            ) : paginatedFabrics.length > 0 ? (
              <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-3 min-[1380px]:grid-cols-4 gap-3.5 sm:gap-4 md:gap-5 lg:gap-6">
                {paginatedFabrics.map((fabric) => (
                  <FabricCard
                    key={fabric.id}
                    fabric={fabric}
                    onViewDetails={onViewFabric}
                    onRequestEnquiry={onRequestEnquiry}
                    variant="shop"
                  />
                ))}
              </div>
            ) : (
              <div className="bg-white border border-stone-200 p-10 sm:p-12 text-center space-y-4">
                <p className="text-stone-600 text-sm">
                  No products matched your selected criteria
                  {activeType !== 'all' ? ` in ${breadcrumbLabel}` : ''}.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3">
                  {activeType !== 'all' && allCollectionMatchesCount > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setActiveType('all');
                        setCurrentPage(1);
                      }}
                      className="px-5 py-2.5 bg-[#4a1122] hover:bg-[#6a1a32] text-[#f7eedf] text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
                    >
                      SHOW {allCollectionMatchesCount} MATCHES IN ALL PRODUCTS
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={clearAllFilters}
                    className="px-5 py-2.5 bg-stone-900 hover:bg-black text-white text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
                  >
                    RESET ALL FILTERS
                  </button>
                </div>
              </div>
            )}

            {/* Bottom Pagination Controls */}
            {totalPages > 1 && (
              <nav
                aria-label="Pagination"
                className="pt-8 pb-4 border-t border-stone-200 flex items-center justify-end gap-1.5 text-xs"
              >
                <button
                  type="button"
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={safeCurrentPage === 1}
                  aria-label="Previous page"
                  className="min-w-[40px] min-h-[40px] flex items-center justify-center text-stone-600 hover:text-stone-900 disabled:opacity-30 disabled:pointer-events-none cursor-pointer"
                  title="Previous Page"
                >
                  <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                </button>

                {Array.from({ length: totalPages }, (_, i) => i + 1).map((pg) => {
                  const isActive = pg === safeCurrentPage;
                  return (
                    <button
                      key={pg}
                      type="button"
                      onClick={() => {
                        setCurrentPage(pg);
                        window.scrollTo({ top: 120, behavior: 'smooth' });
                      }}
                      aria-label={`Page ${pg}`}
                      aria-current={isActive ? 'page' : undefined}
                      className={`min-w-[40px] min-h-[40px] flex items-center justify-center font-medium cursor-pointer transition-colors ${
                        isActive
                          ? 'text-stone-950 font-bold border-b-2 border-stone-900'
                          : 'text-stone-600 hover:text-stone-900'
                      }`}
                    >
                      {pg}
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  disabled={safeCurrentPage === totalPages}
                  aria-label="Next page"
                  className="min-w-[40px] min-h-[40px] flex items-center justify-center text-stone-600 hover:text-stone-900 disabled:opacity-30 disabled:pointer-events-none cursor-pointer"
                  title="Next Page"
                >
                  <ChevronRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </nav>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
