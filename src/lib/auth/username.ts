/** Usernames are the public URL: lowercase, 3–24 chars, no leading/trailing punctuation. */
export const USERNAME_RE = /^[a-z0-9](?:[a-z0-9._-]{1,22})[a-z0-9]$/;

/** Paths used by the app itself, plus names that would confuse visitors. */
export const RESERVED = new Set([
  'about', 'account', 'admin', 'api', 'app', 'assets', 'auth', 'billing', 'blog', 'contact', 'dashboard',
  'demo', 'docs', 'edit', 'editor', 'favicon.ico', 'help', 'home', 'icon.svg', 'legal', 'login', 'logout',
  'me', 'new', 'null', 'pricing', 'privacy', 'register', 'reset', 'robots.txt', 'room', 'rooms', 'root',
  'settings', 'signin', 'signup', 'sitemap.xml', 'static', 'stats', 'status', 'support', 'system', 'terms',
  'u', 'undefined', 'upload', 'uploads', 'user', 'users', 'www', 'mail', 'staff', 'moderator', 'official',
  'roomplus', 'room-plus', 'stripe', 'webhook', 'webhooks', '_next',
]);

export type UsernameCheck = { ok: true; value: string } | { ok: false; reason: 'format' | 'reserved' };

export function normalizeUsername(raw: string): string {
  return raw.trim().toLowerCase();
}

export function checkUsername(raw: string): UsernameCheck {
  const value = normalizeUsername(raw);
  if (!USERNAME_RE.test(value) || /[._-]{2}/.test(value)) return { ok: false, reason: 'format' };
  if (RESERVED.has(value)) return { ok: false, reason: 'reserved' };
  return { ok: true, value };
}
