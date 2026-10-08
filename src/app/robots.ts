import type { MetadataRoute } from 'next';
import { appUrl } from '@/lib/env';

// rendered per request so the sitemap URL follows APP_URL at runtime, not at build time
export const dynamic = 'force-dynamic';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: ['/edit', '/account', '/admin', '/api/', '/reset/'] }],
    sitemap: `${appUrl()}/sitemap.xml`,
  };
}
