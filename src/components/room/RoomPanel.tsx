'use client';

import { useEffect, useRef, useState } from 'react';
import { fmt, type Dict } from '@/lib/i18n/dict';
import {
  toEmbed,
  type AboutContent,
  type LinksContent,
  type MusicContent,
  type PhotosContent,
  type ProjectsContent,
  type SocialContent,
} from '@/lib/room/content';
import { PixelIcon } from './PixelIcon';
import type { StageObject } from './RoomStage';

const NETWORK_NAMES: Record<string, string> = {
  instagram: 'Instagram', tiktok: 'TikTok', x: 'X', bluesky: 'Bluesky', mastodon: 'Mastodon',
  threads: 'Threads', youtube: 'YouTube', twitch: 'Twitch', github: 'GitHub', linkedin: 'LinkedIn',
  spotify: 'Spotify', soundcloud: 'SoundCloud', bandcamp: 'Bandcamp', discord: 'Discord',
  website: 'Website', email: 'Email',
};

function host(u: string) {
  try {
    return new URL(u).hostname.replace(/^www\./, '');
  } catch {
    return u;
  }
}

function ExtLink({ href, children, className }: { href: string; children: React.ReactNode; className?: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer nofollow ugc" className={className}>
      {children}
    </a>
  );
}

function Music({ c, t }: { c: MusicContent; t: Dict['room'] }) {
  const tracks = c?.tracks ?? [];
  if (!tracks.length) return <p className="muted">{t.empty}</p>;
  return (
    <ul className="panel-list">
      {tracks.map((tr, i) => {
        const e = toEmbed(tr.url);
        return (
          <li key={i}>
            {tr.title && <h3 className="panel-subtitle">{tr.title}</h3>}
            {e ? (
              <iframe
                src={e.src}
                height={e.height}
                loading="lazy"
                title={tr.title || e.kind}
                allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                className="embed"
              />
            ) : (
              <ExtLink href={tr.url} className="row-link">
                <span>{tr.title || host(tr.url)}</span>
                <span aria-hidden>↗</span>
              </ExtLink>
            )}
          </li>
        );
      })}
    </ul>
  );
}

function Photos({ c, t }: { c: PhotosContent; t: Dict['room'] }) {
  const photos = c?.photos ?? [];
  const [i, setI] = useState<number | null>(null);
  useEffect(() => {
    if (i === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') setI((v) => (v === null ? v : (v + 1) % photos.length));
      if (e.key === 'ArrowLeft') setI((v) => (v === null ? v : (v - 1 + photos.length) % photos.length));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [i, photos.length]);
  if (!photos.length) return <p className="muted">{t.empty}</p>;
  if (i !== null) {
    const ph = photos[i];
    return (
      <figure className="lightbox">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={ph.src} alt={ph.caption || fmt(t.photoOf, { i: i + 1, n: photos.length })} width={ph.w} height={ph.h} />
        {ph.caption && <figcaption>{ph.caption}</figcaption>}
        <div className="lightbox-nav">
          <button type="button" className="btn btn-ghost" onClick={() => setI((i - 1 + photos.length) % photos.length)}>
            ← {t.prev}
          </button>
          <span className="mono muted">{i + 1} / {photos.length}</span>
          <button type="button" className="btn btn-ghost" onClick={() => setI((i + 1) % photos.length)}>
            {t.next} →
          </button>
        </div>
        <button type="button" className="link-btn" onClick={() => setI(null)}>
          ↖ {photos.length} photos
        </button>
      </figure>
    );
  }
  return (
    <ul className="photo-grid">
      {photos.map((ph, k) => (
        <li key={ph.id}>
          <button type="button" onClick={() => setI(k)} aria-label={ph.caption || fmt(t.photoOf, { i: k + 1, n: photos.length })}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={ph.thumb} alt="" loading="lazy" />
          </button>
        </li>
      ))}
    </ul>
  );
}

function Projects({ c, t }: { c: ProjectsContent; t: Dict['room'] }) {
  const ps = c?.projects ?? [];
  if (!ps.length) return <p className="muted">{t.empty}</p>;
  return (
    <ul className="panel-list projects">
      {ps.map((p, i) => (
        <li key={i} className="project">
          {p.image && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={p.image.thumb} alt="" loading="lazy" className="project-img" />
          )}
          <div>
            <h3 className="panel-subtitle">{p.title}</h3>
            {p.description && <p>{p.description}</p>}
            {p.url && (
              <ExtLink href={p.url} className="inline-link">
                {host(p.url)} ↗
              </ExtLink>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}

function Links({ c, t }: { c: LinksContent; t: Dict['room'] }) {
  const ls = c?.links ?? [];
  if (!ls.length) return <p className="muted">{t.empty}</p>;
  return (
    <ul className="panel-list tight">
      {ls.map((l, i) => (
        <li key={i}>
          <ExtLink href={l.url} className="row-link">
            <span>{l.title}</span>
            <span className="mono muted">{host(l.url)}</span>
          </ExtLink>
        </li>
      ))}
    </ul>
  );
}

function About({ c, t }: { c: AboutContent; t: Dict['room'] }) {
  if (!c?.name && !c?.text && !c?.tagline) return <p className="muted">{t.empty}</p>;
  return (
    <div className="about">
      {c.name && <p className="about-name">{c.name}</p>}
      {c.tagline && <p className="about-tagline">{c.tagline}</p>}
      {c.text?.split(/\n{2,}/).map((para, i) => (
        <p key={i}>{para}</p>
      ))}
      {c.location && <p className="mono muted">⌖ {c.location}</p>}
    </div>
  );
}

function Social({ c, t }: { c: SocialContent; t: Dict['room'] }) {
  const ls = c?.links ?? [];
  if (!ls.length) return <p className="muted">{t.empty}</p>;
  return (
    <ul className="panel-list tight">
      {ls.map((l, i) => {
        const href = l.network === 'email' ? `mailto:${l.url}` : l.url;
        return (
          <li key={i}>
            <ExtLink href={href} className="row-link">
              <span className="row-icon">
                <PixelIcon name={l.network} />
                {NETWORK_NAMES[l.network] ?? l.network}
              </span>
              <span className="mono muted">{l.handle || (l.network === 'email' ? l.url : host(l.url))}</span>
            </ExtLink>
          </li>
        );
      })}
    </ul>
  );
}

export function PanelBody({ object, t }: { object: StageObject; t: Dict['room'] }) {
  const c = object.content as never;
  switch (object.category) {
    case 'music': return <Music c={c} t={t} />;
    case 'photos': return <Photos c={c} t={t} />;
    case 'projects': return <Projects c={c} t={t} />;
    case 'links': return <Links c={c} t={t} />;
    case 'about': return <About c={c} t={t} />;
    case 'social': return <Social c={c} t={t} />;
    default: return null;
  }
}

export function RoomPanel({ object, t, onClose }: { object: StageObject; t: Dict['room']; onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const title = (object.content as { title?: string } | undefined)?.title || object.label;

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      // keep focus inside the dialog
      if (e.key === 'Tab' && panelRef.current) {
        const f = panelRef.current.querySelectorAll<HTMLElement>('a, button, iframe, [tabindex="0"]');
        if (!f.length) return;
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="panel-backdrop" onClick={onClose}>
      <div
        ref={panelRef}
        className="room-panel px-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="room-panel-title"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="room-panel-head">
          <h2 id="room-panel-title" className="pixel-title">
            {title}
          </h2>
          <button ref={closeRef} type="button" className="btn-close" onClick={onClose} aria-label={t.close}>
            <svg width="14" height="14" viewBox="0 0 7 7" shapeRendering="crispEdges" aria-hidden>
              <path d="M0 0h1v1H0zM1 1h1v1H1zM2 2h1v1H2zM3 3h1v1H3zM4 4h1v1H4zM5 5h1v1H5zM6 6h1v1H6zM6 0h1v1H6zM5 1h1v1H5zM4 2h1v1H4zM2 4h1v1H2zM1 5h1v1H1zM0 6h1v1H0z" fill="currentColor" />
            </svg>
          </button>
        </header>
        <div className="room-panel-body">
          <PanelBody object={object} t={t} />
        </div>
      </div>
    </div>
  );
}
