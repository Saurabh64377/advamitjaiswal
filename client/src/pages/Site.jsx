import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Routes, Route, useLocation, useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import { Header, Footer, FloatingActions } from '../components/Layout';
import { SectionRenderer } from '../components/Sections';
import { publicApi } from '../lib/api';
import PageLoader from '../components/Loader/PageLoader.jsx';

const PUBLIC_CONTACT_EMAIL = 'advocateamitgkp@gmail.com';

const Seo = ({ page, settings }) => {
  useEffect(() => {
    if (!page) return;

    const advocateName = settings?.advocateName || settings?.websiteName || 'Advocate';
    document.title = page.seo?.metaTitle || `${page.title} | ${advocateName}`;
    let meta = document.querySelector('meta[name="description"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.name = 'description';
      document.head.appendChild(meta);
    }
    meta.content = page.seo?.metaDescription || page.description || settings?.tagline || '';
    document.querySelector('meta[name="robots"]')?.remove();
    const robots = document.createElement('meta');
    robots.name = 'robots';
    robots.content = page.seo?.index === false ? 'noindex,nofollow' : 'index,follow';
    document.head.appendChild(robots);

    document.querySelector('#advocate-structured-data')?.remove();
    const schema = document.createElement('script');
    schema.id = 'advocate-structured-data';
    schema.type = 'application/ld+json';
    schema.textContent = JSON.stringify({
      '@context': 'https://schema.org', '@type': 'LegalService', name: advocateName,
      description: page.seo?.metaDescription || page.description || settings?.tagline,
      telephone: settings?.callNumber || settings?.mobileNumber || settings?.phone,
      email: PUBLIC_CONTACT_EMAIL, image: page.seo?.ogImage || settings?.logo,
      address: settings?.address ? { '@type': 'PostalAddress', streetAddress: settings.address } : undefined,
      url: window.location.href
    });
    document.head.appendChild(schema);
    return () => document.querySelector('#advocate-structured-data')?.remove();

  }, [page, settings]);

  return null;
};
function DynamicPage({ bootstrap, onLoadingChange }) { const location = useLocation(); const slug = location.pathname === '/' ? 'home' : location.pathname.slice(1).split('/')[0]; const { data: page, isLoading, isError } = useQuery({ queryKey: ['page', slug], queryFn: () => publicApi.page(slug) }); useEffect(() => onLoadingChange(isLoading), [isLoading, onLoadingChange]); if (isLoading) return null; if (isError) return <NotFound />; return <><Seo page={page} settings={bootstrap.settings} /><SectionRenderer sections={page.sections} data={bootstrap} /></>; }
function BlogDetail({ settings, onLoadingChange }) { const { slug } = useParams(); const { data, isLoading, isError } = useQuery({ queryKey: ['blog', slug], queryFn: () => publicApi.contentItem('blog', slug) }); useEffect(() => onLoadingChange(isLoading), [isLoading, onLoadingChange]); if (isLoading) return null; if (isError || !data) return <NotFound />; return <><Seo page={data.item} settings={settings} /><section className="dark-section pt-44 pb-24"><div className="container-narrow"><Link to="/blogs" className="eyebrow flex gap-2 items-center"><ArrowLeft size={13} /> Back to insights</Link><h1 className="serif section-title mt-8">{data.item.title}</h1><p className="body-copy mt-6">{data.item.excerpt}</p></div></section><article className="container-narrow section-pad"><img className="w-full mb-14" src={data.item.featuredImage} alt={data.item.title} /><div className="body-copy text-base [&_h2]:serif [&_h2]:text-4xl [&_h2]:text-ink [&_h2]:mb-5 [&_p]:mb-6" dangerouslySetInnerHTML={{ __html: data.item.content }} /></article></>; }
function NotFound() { return <section className="dark-section min-h-screen grid place-items-center text-center p-8"><div><div className="serif text-[11rem] leading-none text-gold/30">404</div><h1 className="serif text-5xl">This page rests its case.</h1><p className="body-copy mt-5">The page you are looking for could not be found.</p><Link className="btn btn-primary mt-8" to="/">Return home</Link></div></section>; }
export default function Site() {
  const location = useLocation();
  const { data: loaderSettings, isLoading: isLoadingSettings } = useQuery({ queryKey: ['loader-settings'], queryFn: publicApi.loaderSettings, staleTime: 5 * 60_000 });
  const { data: bootstrap, isLoading, isError } = useQuery({ queryKey: ['bootstrap'], queryFn: publicApi.bootstrap });
  const [routeLoading, setRouteLoading] = useState(true);
  const [initialMinimumComplete, setInitialMinimumComplete] = useState(false);
  const navigationStartedAt = useRef(0);
  const navigationTimer = useRef(null);

  const onRouteLoadingChange = useCallback((loading) => {
    if (navigationTimer.current) window.clearTimeout(navigationTimer.current);
    if (loading) {
      navigationStartedAt.current = performance.now();
      setRouteLoading(true);
      return;
    }
    const elapsed = performance.now() - navigationStartedAt.current;
    const remaining = Math.max(0, 240 - elapsed);
    navigationTimer.current = window.setTimeout(() => setRouteLoading(false), remaining);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => setInitialMinimumComplete(true), 480);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => () => {
    if (navigationTimer.current) window.clearTimeout(navigationTimer.current);
  }, []);

  useLayoutEffect(() => {
    onRouteLoadingChange(true);
    window.scrollTo(0, 0);
  }, [location.pathname, onRouteLoadingChange]);

  const initialLoading = isLoadingSettings || isLoading || !initialMinimumComplete;
  if (initialLoading) return <PageLoader settings={loaderSettings} visible={loaderSettings?.loaderEnabled !== false} />;
  if (isError || !bootstrap?.settings) return <NotFound />;

  const loaderConfig = loaderSettings || bootstrap.settings;
  return <div style={{ '--brand-primary': bootstrap.settings.primaryColor }}><Header settings={bootstrap.settings} /><main><Routes><Route path="/blogs/:slug" element={<BlogDetail settings={bootstrap.settings} onLoadingChange={onRouteLoadingChange} />} /><Route path="*" element={<DynamicPage bootstrap={bootstrap} onLoadingChange={onRouteLoadingChange} />} /></Routes></main><Footer settings={bootstrap.settings} headOffice={bootstrap.headOffice} /><FloatingActions settings={bootstrap.settings} /><PageLoader settings={loaderConfig} visible={loaderConfig.loaderEnabled !== false && routeLoading} /></div>;
}