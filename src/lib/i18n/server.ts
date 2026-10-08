import 'server-only';
import { cookies, headers } from 'next/headers';
import type { Lang } from '../room/types';
import { dict } from './dict';

export async function getLang(): Promise<Lang> {
  const c = (await cookies()).get('lang')?.value;
  if (c === 'fr' || c === 'en') return c;
  const al = (await headers()).get('accept-language') ?? '';
  const first = al.split(',')[0]?.trim().toLowerCase() ?? '';
  return first.startsWith('fr') ? 'fr' : 'en';
}

export async function getDict() {
  const lang = await getLang();
  return { lang, t: dict(lang) };
}
