import { useEffect } from 'react';

type JsonLd = Record<string, unknown> | Array<Record<string, unknown>>;

type SeoConfig = {
  title: string;
  description: string;
  canonicalPath: string;
  keywords?: string;
  jsonLd?: JsonLd;
};

const SITE_URL = 'https://goldemy.org';
const DEFAULT_TITLE = 'گلدِمی | آکادمی هوشمند معامله‌گران طلای آبشده ایران';
const DEFAULT_DESCRIPTION = 'گلدِمی؛ محیط آموزش و تمرین معامله‌گری طلای آبشده، مدیریت ریسک و شناخت رفتار معاملاتی.';

function setMeta(selector: string, attrs: Record<string, string>) {
  let element = document.head.querySelector<HTMLMetaElement>(selector);
  if (!element) {
    element = document.createElement('meta');
    document.head.appendChild(element);
  }
  Object.entries(attrs).forEach(([key, value]) => element!.setAttribute(key, value));
}

function setCanonical(url: string) {
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.rel = 'canonical';
    document.head.appendChild(link);
  }
  link.href = url;
}

export function usePublicSeo({ title, description, canonicalPath, keywords, jsonLd }: SeoConfig) {
  useEffect(() => {
    const canonical = `${SITE_URL}${canonicalPath}`;
    document.title = title;
    setMeta('meta[name="description"]', { name: 'description', content: description });
    setMeta('meta[name="robots"]', { name: 'robots', content: 'index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1' });
    setMeta('meta[property="og:title"]', { property: 'og:title', content: title });
    setMeta('meta[property="og:description"]', { property: 'og:description', content: description });
    setMeta('meta[property="og:url"]', { property: 'og:url', content: canonical });
    setMeta('meta[property="og:type"]', { property: 'og:type', content: 'website' });
    setMeta('meta[name="twitter:title"]', { name: 'twitter:title', content: title });
    setMeta('meta[name="twitter:description"]', { name: 'twitter:description', content: description });
    if (keywords) setMeta('meta[name="keywords"]', { name: 'keywords', content: keywords });
    setCanonical(canonical);

    const id = 'goldemy-page-jsonld';
    document.getElementById(id)?.remove();
    if (jsonLd) {
      const script = document.createElement('script');
      script.id = id;
      script.type = 'application/ld+json';
      script.textContent = JSON.stringify(jsonLd);
      document.head.appendChild(script);
    }

    return () => {
      document.getElementById(id)?.remove();
      document.title = DEFAULT_TITLE;
      setMeta('meta[name="description"]', { name: 'description', content: DEFAULT_DESCRIPTION });
      setCanonical(`${SITE_URL}/`);
    };
  }, [canonicalPath, description, jsonLd, keywords, title]);
}

