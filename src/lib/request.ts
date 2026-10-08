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

/**
 * Nginx Proxy Manager sets X-Real-IP to the connecting address and *appends* it to
 * X-Forwarded-For, so only X-Real-IP or the last X-Forwarded-For entry can be trusted;
 * earlier entries are whatever the client sent.
 */
export function ipFromHeaders(h: Headers): string {
  const real = h.get('x-real-ip')?.trim();
  if (real) return real;
  const xff = h.get('x-forwarded-for');
  if (xff) return xff.split(',').pop()!.trim();
  return '0.0.0.0';
}
