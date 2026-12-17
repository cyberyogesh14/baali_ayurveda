import { useEffect } from 'react';

export const SITE_URL = 'https://baaliayurveda.com';
export const BRAND_NAME = 'Baali Ayurveda';
export const DEFAULT_TITLE =
  'Baali Ayurveda | Organic Ayurveda Products — Natural Skincare, Hair & Wellness';
export const DEFAULT_DESCRIPTION =
  'Shop Baali Ayurveda (also searched as Bali Ayurveda) for 100% pure, organic Ayurveda products in India—herbal dantmanjan, organic herbal soap, bhringraj hair oil, herbal shampoo, face wash, ashwagandha, and natural wellness remedies.';
export const DEFAULT_KEYWORDS =
  'Baali Ayurveda, Bali Ayurveda, Organic Ayurveda, organic ayurvedic products, natural ayurveda, herbal dantmanjan, organic herbal soap, herbal shampoo, herbal face wash, ashwagandha, bhringraj hair oil, kumkumadi tailam, triphala churna';
export const DEFAULT_OG_IMAGE =
  'https://ik.imagekit.io/cyberyogesh14/Gemini_Generated_Image_8dmiha8dmiha8dmi.png';

const INDEX_ROBOTS =
  'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';
const NOINDEX_ROBOTS = 'noindex, nofollow';

function upsertMeta(attrName, attrValue, content) {
  if (!content) return;
  let el = document.head.querySelector(`meta[${attrName}="${attrValue}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, attrValue);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonical(href) {
  let link = document.head.querySelector('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

function normalizeCanonical(path) {
  if (!path) return `${SITE_URL}/`;
  if (/^https?:\/\//i.test(path)) return path;
  const clean = path.startsWith('/') ? path : `/${path}`;
  return `${SITE_URL}${clean}`;
}

/**
 * Updates document title, meta tags, canonical link, and route-level JSON-LD.
 */
export default function Seo({
  title = DEFAULT_TITLE,
  description = DEFAULT_DESCRIPTION,
  keywords = DEFAULT_KEYWORDS,
  path = '/',
  image = DEFAULT_OG_IMAGE,
  type = 'website',
  noIndex = false,
  jsonLd = null,
}) {
  const jsonLdString = jsonLd ? JSON.stringify(jsonLd) : '';

  useEffect(() => {
    const canonicalUrl = normalizeCanonical(path);
    const robotsContent = noIndex ? NOINDEX_ROBOTS : INDEX_ROBOTS;
    const resolvedImage = image || DEFAULT_OG_IMAGE;

    document.title = title;
    upsertCanonical(canonicalUrl);

    upsertMeta('name', 'description', description);
    upsertMeta('name', 'keywords', keywords);
    upsertMeta('name', 'robots', robotsContent);

    upsertMeta('property', 'og:type', type);
    upsertMeta('property', 'og:site_name', BRAND_NAME);
    upsertMeta('property', 'og:title', title);
    upsertMeta('property', 'og:description', description);
    upsertMeta('property', 'og:url', canonicalUrl);
    upsertMeta('property', 'og:image', resolvedImage);

    upsertMeta('name', 'twitter:card', 'summary_large_image');
    upsertMeta('name', 'twitter:title', title);
    upsertMeta('name', 'twitter:description', description);
    upsertMeta('name', 'twitter:image', resolvedImage);

    const existingScript = document.head.querySelector('script[data-seo-route="true"]');
    if (jsonLdString) {
      const script = existingScript || document.createElement('script');
      script.type = 'application/ld+json';
      script.setAttribute('data-seo-route', 'true');
      script.textContent = jsonLdString;
      if (!existingScript) {
        document.head.appendChild(script);
      }
    } else if (existingScript) {
      existingScript.remove();
    }

    return () => {
      const routeScript = document.head.querySelector('script[data-seo-route="true"]');
      if (routeScript) {
        routeScript.remove();
      }
    };
  }, [title, description, keywords, path, image, type, noIndex, jsonLdString]);

  return null;
}
