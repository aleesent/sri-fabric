import React, { useState, useEffect } from 'react';
import { Header } from './components/Header.tsx';
import { Footer } from './components/Footer.tsx';

// Primary Landing View & SEO
import { HomeView } from './views/HomeView.tsx';
import { SEOHead } from './components/SEOHead.tsx';
import { PAGE_SEO_CONFIG } from './config/seoPages.ts';

// Code-split secondary public routes & modals (loaded on-demand when visited/opened)
const EnquiryModal = React.lazy(() => import('./components/EnquiryModal.tsx').then((m) => ({ default: m.EnquiryModal })));
const CatalogueView = React.lazy(() => import('./views/CatalogueView.tsx').then((m) => ({ default: m.CatalogueView })));
const FabricDetailView = React.lazy(() => import('./views/FabricDetailView.tsx').then((m) => ({ default: m.FabricDetailView })));
const CollectionsView = React.lazy(() => import('./views/CollectionsView.tsx').then((m) => ({ default: m.CollectionsView })));
const AboutView = React.lazy(() => import('./views/AboutView.tsx').then((m) => ({ default: m.AboutView })));
const ContactView = React.lazy(() => import('./views/ContactView.tsx').then((m) => ({ default: m.ContactView })));
const ManufacturingView = React.lazy(() => import('./views/ManufacturingView.tsx').then((m) => ({ default: m.ManufacturingView })));
const BlogView = React.lazy(() => import('./views/BlogView.tsx').then((m) => ({ default: m.BlogView })));
const LocationView = React.lazy(() => import('./views/LocationView.tsx').then((m) => ({ default: m.LocationView })));

// Code-split all Admin Views (completely isolates admin bundle and Excel/email suites from public buyers)
const AdminLayout = React.lazy(() => import('./views/admin/AdminLayout.tsx').then((m) => ({ default: m.AdminLayout })));
const AdminLogin = React.lazy(() => import('./views/admin/AdminLogin.tsx').then((m) => ({ default: m.AdminLogin })));
const AdminDashboard = React.lazy(() => import('./views/admin/AdminDashboard.tsx').then((m) => ({ default: m.AdminDashboard })));
const AdminFabrics = React.lazy(() => import('./views/admin/AdminFabrics.tsx').then((m) => ({ default: m.AdminFabrics })));
const AdminEnquiries = React.lazy(() => import('./views/admin/AdminEnquiries.tsx').then((m) => ({ default: m.AdminEnquiries })));
const AdminCollections = React.lazy(() => import('./views/admin/AdminCollections.tsx').then((m) => ({ default: m.AdminCollections })));
const AdminCategories = React.lazy(() => import('./views/admin/AdminCategories.tsx').then((m) => ({ default: m.AdminCategories })));
const AdminHeroSlides = React.lazy(() => import('./views/admin/AdminHeroSlides.tsx').then((m) => ({ default: m.AdminHeroSlides })));
const AdminContacts = React.lazy(() => import('./views/admin/AdminContacts.tsx').then((m) => ({ default: m.AdminContacts })));
const AdminBlog = React.lazy(() => import('./views/admin/AdminBlog.tsx').then((m) => ({ default: m.AdminBlog })));
const AdminTestimonials = React.lazy(() => import('./views/admin/AdminTestimonials.tsx').then((m) => ({ default: m.AdminTestimonials })));
const AdminManufacturing = React.lazy(() => import('./views/admin/AdminManufacturing.tsx').then((m) => ({ default: m.AdminManufacturing })));
const AdminSubscribers = React.lazy(() => import('./views/admin/AdminSubscribers.tsx').then((m) => ({ default: m.AdminSubscribers })));
const AdminMedia = React.lazy(() => import('./views/admin/AdminMedia.tsx').then((m) => ({ default: m.AdminMedia })));
const AdminSettings = React.lazy(() => import('./views/admin/AdminSettings.tsx').then((m) => ({ default: m.AdminSettings })));
const AdminShopTheLook = React.lazy(() => import('./views/admin/AdminShopTheLook.tsx').then((m) => ({ default: m.AdminShopTheLook })));
const AdminPromotionalEmails = React.lazy(() => import('./views/admin/AdminPromotionalEmails.tsx').then((m) => ({ default: m.AdminPromotionalEmails })));

export default function App() {
  const [currentPath, setCurrentPath] = useState<string>(
    () => (window.location.pathname || '/') + (window.location.search || '')
  );
  const [enquiryModalOpen, setEnquiryModalOpen] = useState(false);
  const [enquiryFabricName, setEnquiryFabricName] = useState<string>('');

  // Admin Auth State
  const [adminToken, setAdminToken] = useState<string | null>(() => {
    return localStorage.getItem('sri_admin_token') || null;
  });
  const [adminUser, setAdminUser] = useState<{ name: string; email: string }>(() => {
    const saved = localStorage.getItem('sri_admin_user');
    return saved ? JSON.parse(saved) : { name: 'SRI Fabrics Admin', email: 'admin@srifabrics.com' };
  });
  const [adminTab, setAdminTab] = useState<string>('dashboard');

  // Handle URL history state & sync (preserve query params on Back/Forward)
  useEffect(() => {
    const handlePopState = () => {
      setCurrentPath((window.location.pathname || '/') + (window.location.search || ''));
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Ensure scroll is instantly at top whenever route changes so hero slide is never hidden
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  }, [currentPath]);

  const navigateTo = (path: string) => {
    if (path !== currentPath) {
      window.history.pushState({}, '', path);
      setCurrentPath(path);
    }
    // Always instantly scroll to the absolute top so the slide is completely visible right from header
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  };

  const handleOpenEnquiry = (fabricName?: string) => {
    setEnquiryFabricName(fabricName || '');
    setEnquiryModalOpen(true);
  };

  const handleAdminLogin = (token: string, admin: any) => {
    setAdminToken(token);
    setAdminUser(admin);
    localStorage.setItem('sri_admin_token', token);
    localStorage.setItem('sri_admin_user', JSON.stringify(admin));
    navigateTo('/arvexa');
  };

  const handleAdminLogout = () => {
    setAdminToken(null);
    localStorage.removeItem('sri_admin_token');
    localStorage.removeItem('sri_admin_user');
    navigateTo('/arvexa');
  };

  // Route Dispatcher
  const renderContent = () => {
    // 1. Admin Routing (Hidden route accessible via /arvexa — always noindex)
    if (currentPath.startsWith('/arvexa') || currentPath.startsWith('/admin')) {
      if (!adminToken) {
        return (
          <>
            <SEOHead
              title="Admin Login | SRI FABRIC"
              description="SRI FABRIC internal administration portal."
              keywords=""
              canonicalPath={currentPath.split('?')[0]}
              robots="noindex, nofollow"
            />
            <AdminLogin
              onLoginSuccess={handleAdminLogin}
              onBackToSite={() => navigateTo('/')}
            />
          </>
        );
      }

      return (
        <>
          <SEOHead
            title="Admin Console | SRI FABRIC"
            description="SRI FABRIC internal administration portal."
            keywords=""
            canonicalPath={currentPath.split('?')[0]}
            robots="noindex, nofollow"
          />
          <AdminLayout
            currentTab={adminTab}
            onTabChange={setAdminTab}
            onLogout={handleAdminLogout}
            adminUser={adminUser}
          >
            {adminTab === 'dashboard' && (
              <AdminDashboard token={adminToken} onNavigateTab={setAdminTab} />
            )}
            {adminTab === 'enquiries' && <AdminEnquiries token={adminToken} />}
            {adminTab === 'fabrics' && <AdminFabrics token={adminToken} />}
            {adminTab === 'collections' && <AdminCollections token={adminToken} />}
            {adminTab === 'categories' && <AdminCategories token={adminToken} />}
            {adminTab === 'hero-slides' && <AdminHeroSlides token={adminToken} />}
            {adminTab === 'shop-the-look' && <AdminShopTheLook token={adminToken} />}
            {adminTab === 'contacts' && <AdminContacts token={adminToken} />}
            {adminTab === 'blog' && <AdminBlog token={adminToken} />}
            {adminTab === 'testimonials' && <AdminTestimonials token={adminToken} />}
            {adminTab === 'manufacturing' && <AdminManufacturing token={adminToken} />}
            {adminTab === 'subscribers' && <AdminSubscribers token={adminToken} />}
            {adminTab === 'promotional-emails' && <AdminPromotionalEmails token={adminToken} />}
            {adminTab === 'media' && <AdminMedia token={adminToken} />}
            {adminTab === 'settings' && <AdminSettings token={adminToken} />}
          </AdminLayout>
        </>
      );
    }

    // 2. Public Dynamic Routing
    if (currentPath.startsWith('/fabrics/')) {
      const slug = currentPath.replace('/fabrics/', '').split('?')[0];
      return (
        <FabricDetailView
          slug={slug}
          onBack={() => navigateTo('/sarees')}
          onRequestEnquiry={handleOpenEnquiry}
          onViewFabric={(s) => navigateTo(`/fabrics/${s}`)}
          onNavigate={navigateTo}
        />
      );
    }

    if (currentPath.startsWith('/blog/')) {
      const slug = currentPath.replace('/blog/', '').split('?')[0];
      return <BlogView initialSlug={slug} onNavigate={navigateTo} />;
    }

    if (currentPath.startsWith('/collections/')) {
      const slug = currentPath.replace('/collections/', '').split('?')[0].replace(/\/+$/, '');
      return (
        <CollectionsView
          initialSlug={slug}
          onViewFabric={(s) => navigateTo(`/fabrics/${s}`)}
          onRequestEnquiry={handleOpenEnquiry}
          onNavigate={navigateTo}
        />
      );
    }

    // 3. Location-Based Sourcing Hub Routing
    if (currentPath.startsWith('/locations/')) {
      const slug = currentPath.replace('/locations/', '').split('?')[0];
      return (
        <LocationView
          locationSlug={slug}
          onNavigate={navigateTo}
          onRequestEnquiry={handleOpenEnquiry}
        />
      );
    }

    // Shorthand Location Aliases
    const locationAliases: Record<string, string> = {
      '/fabric-wholesale-surat': 'surat',
      '/textile-wholesale-gujarat': 'gujarat',
      '/b2b-fabric-ahmedabad': 'ahmedabad',
      '/wholesale-fabric-mumbai': 'mumbai',
      '/b2b-textile-delhi': 'delhi',
      '/wholesale-fabric-jaipur': 'jaipur',
      '/fabric-wholesale-bengaluru': 'bengaluru',
      '/b2b-textile-india': 'india',
      '/locations': 'india',
    };

    const cleanPath = currentPath.split('?')[0].replace(/\/+$/, '') || '/';
    if (locationAliases[cleanPath]) {
      return (
        <LocationView
          locationSlug={locationAliases[cleanPath]}
          onNavigate={navigateTo}
          onRequestEnquiry={handleOpenEnquiry}
        />
      );
    }

    // Parse query params directly from reactive currentPath so every search/filter change updates immediately
    const queryString = currentPath.includes('?') ? currentPath.slice(currentPath.indexOf('?') + 1) : '';
    const searchParams = new URLSearchParams(queryString);
    const catQuery = searchParams.get('category') || undefined;
    const searchQuery = searchParams.get('search') || searchParams.get('q') || undefined;
    const typeQuery = searchParams.get('fabricType') || searchParams.get('type') || undefined;

    switch (cleanPath) {
      case '/search':
      case '/catalogue':
      case '/all-products':
      case '/all':
        return (
          <>
            <SEOHead
              {...PAGE_SEO_CONFIG['/search']}
              title={
                searchQuery
                  ? `Search: "${searchQuery}" | SRI FABRIC Surat`
                  : PAGE_SEO_CONFIG['/search'].title
              }
            />
            <CatalogueView
              key={`search-${typeQuery || 'all'}`}
              collectionType={
                typeQuery === 'fabric'
                  ? 'fabric'
                  : typeQuery === 'top-dupatta'
                  ? 'top-dupatta'
                  : typeQuery === 'saree'
                  ? 'saree'
                  : 'all'
              }
              initialCategory={catQuery}
              initialSearch={searchQuery || ''}
              initialFabricType={typeQuery}
              onViewFabric={(slug) => navigateTo(`/fabrics/${slug}`)}
              onRequestEnquiry={handleOpenEnquiry}
              onNavigate={navigateTo}
            />
          </>
        );

      case '/fabrics':
      case '/fabric':
        return (
          <>
            <SEOHead {...PAGE_SEO_CONFIG['/fabrics']} />
            <CatalogueView
              key="fabric-catalogue"
              collectionType="fabric"
              initialCategory={catQuery}
              initialSearch={searchQuery}
              initialFabricType={typeQuery}
              onViewFabric={(slug) => navigateTo(`/fabrics/${slug}`)}
              onRequestEnquiry={handleOpenEnquiry}
              onNavigate={navigateTo}
            />
          </>
        );

      case '/top-dupatta':
      case '/top-dupatta-set':
      case '/topdupatta':
        return (
          <>
            <SEOHead {...PAGE_SEO_CONFIG['/top-dupatta']} />
            <CatalogueView
              key="top-dupatta-catalogue"
              collectionType="top-dupatta"
              initialCategory={catQuery}
              initialSearch={searchQuery}
              initialFabricType={typeQuery}
              onViewFabric={(slug) => navigateTo(`/fabrics/${slug}`)}
              onRequestEnquiry={handleOpenEnquiry}
              onNavigate={navigateTo}
            />
          </>
        );

      case '/shop':
      case '/sarees':
      case '/saree':
      case '/dresses':
      case '/dress':
      case '/kurti-set':
      case '/kurti-sets':
        return (
          <>
            <SEOHead {...PAGE_SEO_CONFIG['/sarees']} />
            <CatalogueView
              key={`sarees-${catQuery || 'all'}`}
              collectionType="saree"
              initialCategory={catQuery}
              initialSearch={searchQuery}
              initialFabricType={typeQuery}
              onViewFabric={(slug) => navigateTo(`/fabrics/${slug}`)}
              onRequestEnquiry={handleOpenEnquiry}
              onNavigate={navigateTo}
            />
          </>
        );

      case '/collections':
        return (
          <CollectionsView
            onViewFabric={(slug) => navigateTo(`/fabrics/${slug}`)}
            onRequestEnquiry={handleOpenEnquiry}
            onNavigate={navigateTo}
          />
        );

      case '/about':
      case '/about-us':
        return (
          <>
            <SEOHead {...PAGE_SEO_CONFIG['/about']} />
            <AboutView
              onNavigate={navigateTo}
              onRequestEnquiry={() => handleOpenEnquiry()}
            />
          </>
        );

      case '/manufacturing':
        return (
          <>
            <SEOHead {...PAGE_SEO_CONFIG['/manufacturing']} />
            <ManufacturingView
              onRequestEnquiry={handleOpenEnquiry}
              onNavigate={navigateTo}
            />
          </>
        );

      case '/global-reach':
        return (
          <>
            <SEOHead {...PAGE_SEO_CONFIG['/global-reach']} />
            <AboutView
              onNavigate={navigateTo}
              onRequestEnquiry={() => handleOpenEnquiry()}
            />
          </>
        );

      case '/blog':
        return (
          <>
            <SEOHead {...PAGE_SEO_CONFIG['/blog']} />
            <BlogView onNavigate={navigateTo} />
          </>
        );

      case '/contact':
      case '/contact-us':
      case '/enquiry':
        return (
          <>
            <SEOHead {...PAGE_SEO_CONFIG['/contact']} />
            <ContactView />
          </>
        );

      case '/':
      case '/home':
      default:
        return (
          <>
            <SEOHead {...PAGE_SEO_CONFIG['/']} />
            <HomeView
              onNavigate={navigateTo}
              onRequestEnquiry={handleOpenEnquiry}
              onViewFabric={(slug) => navigateTo(`/fabrics/${slug}`)}
            />
          </>
        );
    }
  };

  const isAdminRoute = currentPath.startsWith('/arvexa') || currentPath.startsWith('/admin');

  return (
    <div className="min-h-screen flex flex-col justify-between selection:bg-[#4a1122] selection:text-[#f7e6c4]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] focus:px-4 focus:py-2 focus:bg-[#dfb15b] focus:text-[#1c050d] focus:font-bold focus:text-xs focus:rounded focus:shadow-lg"
      >
        Skip to main content
      </a>

      {/* Show Public Header only on non-admin routes */}
      {!isAdminRoute && (
        <Header
          currentPath={currentPath}
          onNavigate={navigateTo}
          onRequestEnquiry={handleOpenEnquiry}
        />
      )}

      {/* Main Page Area */}
      <main id="main-content" className="flex-1">
        <React.Suspense
          fallback={
            <div className="min-h-[50vh] flex flex-col items-center justify-center py-24 text-center">
              <div className="w-8 h-8 border-2 border-[#4a1122] border-t-transparent rounded-full animate-spin mb-3"></div>
              <p className="text-xs uppercase tracking-widest text-[#4a1122]/80 font-sans">
                Loading SRI FABRIC Experience...
              </p>
            </div>
          }
        >
          {renderContent()}
        </React.Suspense>
      </main>

      {/* Show Public Footer only on non-admin routes */}
      {!isAdminRoute && <Footer onNavigate={navigateTo} />}

      {/* B2B Enquiry Modal (loaded on-demand when opened) */}
      {enquiryModalOpen && (
        <React.Suspense fallback={null}>
          <EnquiryModal
            isOpen={enquiryModalOpen}
            onClose={() => setEnquiryModalOpen(false)}
            defaultFabricName={enquiryFabricName}
          />
        </React.Suspense>
      )}
    </div>
  );
}
