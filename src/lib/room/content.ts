import { z } from 'zod';
import type { Category } from './types';

/**
 * Content schemas, one per category. Shared by the editor (forms), the
 * server (validation on save) and the public room (panels).
 */

/** Tiny pixel version of each uploaded photo, drawn inside frames. */
export const MICRO_W = 16;
export const MICRO_H = 12;

const hex = z.string().regex(/^#[0-9a-f]{6}$/i);
const text = (max: number) => z.string().trim().max(max);
export const safeUrl = z
  .string()
  .trim()
  .max(500)
  .refine((u) => {
    try {
      const url = new URL(u);
      return url.protocol === 'https:' || url.protocol === 'http:';
    } catch {
      return false;
    }
  }, 'Invalid URL');

/** Server-generated paths for uploaded images (never user-typed). */
const uploadPath = z.string().regex(/^\/u\/[a-z0-9-]+\/[a-z0-9-]+\.webp$/i);

export const photoSchema = z.object({
  id: z.string().max(64),
  src: uploadPath,
  thumb: uploadPath,
  w: z.number().int().positive().max(4000),
  h: z.number().int().positive().max(4000),
  micro: z.array(hex).length(MICRO_W * MICRO_H).optional(),
  caption: text(140).optional(),
});
export type Photo = z.infer<typeof photoSchema>;

export const musicSchema = z.object({
  title: text(80).optional(),
  tracks: z.array(z.object({ url: safeUrl, title: text(80).optional() })).max(12),
});

export const photosSchema = z.object({
  title: text(80).optional(),
  photos: z.array(photoSchema).max(24),
});

export const projectsSchema = z.object({
  title: text(80).optional(),
  projects: z
    .array(
      z.object({
        title: text(80).min(1),
        description: text(400).optional(),
        url: safeUrl.optional().or(z.literal('')),
        image: photoSchema.optional(),
      }),
    )
    .max(12),
});

export const linksSchema = z.object({
  title: text(80).optional(),
  links: z.array(z.object({ title: text(80).min(1), url: safeUrl })).max(30),
});

export const aboutSchema = z.object({
  name: text(60).optional(),
  tagline: text(120).optional(),
  text: text(1500).optional(),
  location: text(80).optional(),
});

export const SOCIALS = [
  'instagram', 'tiktok', 'x', 'bluesky', 'mastodon', 'threads', 'youtube', 'twitch',
  'github', 'linkedin', 'spotify', 'soundcloud', 'bandcamp', 'discord', 'website', 'email',
] as const;
export type Social = (typeof SOCIALS)[number];

export const socialSchema = z.object({
  title: text(80).optional(),
  links: z
    .array(
      z.object({
        network: z.enum(SOCIALS),
        /** URL, or an email address for `email`. */
        url: z.string().trim().max(300),
        handle: text(60).optional(),
      }),
    )
    .max(20),
});

export const signSchema = z.object({ text: text(16) });

export const CONTENT_SCHEMAS = {
  music: musicSchema,
  photos: photosSchema,
  projects: projectsSchema,
  links: linksSchema,
  about: aboutSchema,
  social: socialSchema,
} as const satisfies Partial<Record<Category, z.ZodType>>;

export type MusicContent = z.infer<typeof musicSchema>;
export type PhotosContent = z.infer<typeof photosSchema>;
export type ProjectsContent = z.infer<typeof projectsSchema>;
export type LinksContent = z.infer<typeof linksSchema>;
export type AboutContent = z.infer<typeof aboutSchema>;
export type SocialContent = z.infer<typeof socialSchema>;

/** Empty content for a new object of a given category. */
export function emptyContent(category: Category): unknown {
  switch (category) {
    case 'music': return { tracks: [] };
    case 'photos': return { photos: [] };
    case 'projects': return { projects: [] };
    case 'links': return { links: [] };
    case 'about': return {};
    case 'social': return { links: [] };
    default: return undefined;
  }
}

// ───────────────────────────── embeds ─────────────────────────────

export type Embed =
  | { kind: 'spotify'; src: string; height: number }
  | { kind: 'soundcloud'; src: string; height: number }
  | { kind: 'youtube'; src: string; height: number };

/** Turn a pasted link into a whitelisted embed URL, or null for a plain link. */
export function toEmbed(raw: string): Embed | null {
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    return null;
  }
  const host = u.hostname.replace(/^www\./, '');
  if (host === 'open.spotify.com') {
    const m = u.pathname.match(/^\/(?:intl-[a-z]+\/)?(track|album|playlist|artist|episode|show)\/([A-Za-z0-9]+)/);
    if (m) return { kind: 'spotify', src: `https://open.spotify.com/embed/${m[1]}/${m[2]}?theme=0`, height: m[1] === 'track' || m[1] === 'episode' ? 152 : 352 };
  }
  if (host === 'soundcloud.com' || host === 'on.soundcloud.com') {
    const src = `https://w.soundcloud.com/player/?url=${encodeURIComponent(u.toString())}&color=%23f0a64b&auto_play=false&visual=false&show_comments=false`;
    return { kind: 'soundcloud', src, height: u.pathname.includes('/sets/') ? 300 : 166 };
  }
  let yt: string | null = null;
  if (host === 'youtu.be') yt = u.pathname.slice(1);
  if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'music.youtube.com') {
    if (u.pathname === '/watch') yt = u.searchParams.get('v');
    else if (u.pathname.startsWith('/shorts/') || u.pathname.startsWith('/embed/')) yt = u.pathname.split('/')[2];
    const list = u.searchParams.get('list');
    if (!yt && list && /^[\w-]+$/.test(list)) return { kind: 'youtube', src: `https://www.youtube-nocookie.com/embed/videoseries?list=${list}`, height: 220 };
  }
  if (yt && /^[\w-]{6,20}$/.test(yt)) return { kind: 'youtube', src: `https://www.youtube-nocookie.com/embed/${yt}`, height: 220 };
  return null;
}
