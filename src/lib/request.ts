import 'server-only';
import { headers } from 'next/headers';

/**
 * Client IP. The app is meant to run behind Nginx Proxy Manager, which sets
 * X-Forwarded-For / X-Real-IP; never expose the app port directly.
 */
export async function clientIp(): Promise<string> {
  const h = await headers();
  return ipFromHeaders(h);
}

export function ipFromHeaders(h: Headers): string {
  const xff = h.get('x-forwarded-for');
  if (xff) return xff.split(',')[0].trim();
  return h.get('x-real-ip')?.trim() || '0.0.0.0';
}
