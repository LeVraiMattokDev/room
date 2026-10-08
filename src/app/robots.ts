import type { MetadataRoute } from 'next';
import { appUrl } from '@/lib/env';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: ['/edit', '/account', '/admin', '/api/', '/reset/'] }],
    sitemap: `${appUrl()}/sitemap.xml`,
  };
}
