'use client';

import { useId, useRef, useState, type ReactNode } from 'react';
import type { Dict } from '@/lib/i18n/dict';
import {
  SOCIALS,
  toEmbed,
  type AboutContent,
  type LinksContent,
  type MusicContent,
  type Photo,
  type PhotosContent,
  type ProjectsContent,
  type SocialContent,
} from '@/lib/room/content';
import type { Category } from '@/lib/room/types';

type T = Dict['editor'];

function move<X>(arr: X[], i: number, d: -1 | 1): X[] {
  const j = i + d;
  if (j < 0 || j >= arr.length) return arr;
  const out = [...arr];
  [out[i], out[j]] = [out[j], out[i]];
  return out;
}

function Field({ label, children, hint }: { label: string; children: (id: string) => ReactNode; hint?: string }) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children(id)}
      {hint && <p className="hint">{hint}</p>}
    </div>
  );
}

/** A reorderable list of items with add/remove. */
function ListEditor<X>({
  items,
  onChange,
  render,
  make,
  t,
  max,
}: {
  items: X[];
  onChange: (items: X[]) => void;
  render: (item: X, set: (x: X) => void, i: number) => ReactNode;
  make: () => X;
  t: T;
  max: number;
}) {
  return (
    <div className="list-editor">
      {items.map((item, i) => (
        <div className="list-item" key={i}>
          <div className="list-item-body">{render(item, (x) => onChange(items.map((it, k) => (k === i ? x : it))), i)}</div>
          <div className="list-item-tools">
            <button type="button" className="icon-btn" onClick={() => onChange(move(items, i, -1))} disabled={i === 0} aria-label={t.up}>↑</button>
            <button type="button" className="icon-btn" onClick={() => onChange(move(items, i, 1))} disabled={i === items.length - 1} aria-label={t.down}>↓</button>
            <button type="button" className="icon-btn danger" onClick={() => onChange(items.filter((_, k) => k !== i))} aria-label={t.removeItem}>×</button>
          </div>
        </div>
      ))}
      {items.length < max && (
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => onChange([...items, make()])}>
          + {t.addItem}
        </button>
      )}
    </div>
  );
}

async function uploadFile(file: File): Promise<Photo> {
  const fd = new FormData();
  fd.append('file', file);
  const res = await fetch('/api/upload', { method: 'POST', body: fd });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error ?? 'upload');
  return json.photo as Photo;
}

const UPLOAD_ERRORS: Record<string, { en: string; fr: string }> = {
  tooLarge: { en: 'File too large (10 MB max).', fr: 'Fichier trop lourd (10 Mo max).' },
  notImage: { en: 'This file is not a supported image.', fr: 'Ce fichier n’est pas une image prise en charge.' },
  quota: { en: 'Photo limit reached for your plan.', fr: 'Limite de photos atteinte pour ta formule.' },
  rate: { en: 'Too many uploads, try again later.', fr: 'Trop d’envois, réessaie plus tard.' },
};

function UploadButton({ t, multiple, onUploaded, lang }: { t: T; multiple?: boolean; onUploaded: (p: Photo) => void; lang: 'en' | 'fr' }) {
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  return (
    <div className="upload">
      <input
        ref={ref}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif,image/avif,image/heic"
        multiple={multiple}
        hidden
        onChange={async (e) => {
          const files = [...(e.target.files ?? [])];
          e.target.value = '';
          setBusy(true);
          setErr(null);
          for (const f of files) {
            try {
              onUploaded(await uploadFile(f));
            } catch (x) {
              const code = (x as Error).message;
              setErr(UPLOAD_ERRORS[code]?.[lang] ?? t.uploadError);
              break;
            }
          }
          setBusy(false);
        }}
      />
      <button type="button" className="btn btn-ghost btn-sm" disabled={busy} onClick={() => ref.current?.click()}>
        {busy ? t.uploading : t.upload}
      </button>
      {err && <p className="error">{err}</p>}
    </div>
  );
}

function MusicForm({ c, set, t }: { c: MusicContent; set: (c: MusicContent) => void; t: T }) {
  return (
    <>
      <Field label={t.fields.title}>{(id) => <input id={id} value={c.title ?? ''} maxLength={80} onChange={(e) => set({ ...c, title: e.target.value })} />}</Field>
      <p className="hint">{t.musicHelp}</p>
      <ListEditor
        t={t}
        max={12}
        items={c.tracks ?? []}
        onChange={(tracks) => set({ ...c, tracks })}
        make={() => ({ url: '', title: '' })}
        render={(tr, setTr) => (
          <>
            <Field label={t.fields.url}>
              {(id) => <input id={id} type="url" inputMode="url" placeholder="https://open.spotify.com/…" value={tr.url} onChange={(e) => setTr({ ...tr, url: e.target.value })} />}
            </Field>
            {tr.url && <p className="hint mono">{toEmbed(tr.url)?.kind ?? 'link'}</p>}
            <Field label={t.fields.trackTitle}>{(id) => <input id={id} value={tr.title ?? ''} maxLength={80} onChange={(e) => setTr({ ...tr, title: e.target.value })} />}</Field>
          </>
        )}
      />
    </>
  );
}

function PhotosForm({ c, set, t, lang }: { c: PhotosContent; set: (c: PhotosContent) => void; t: T; lang: 'en' | 'fr' }) {
  const photos = c.photos ?? [];
  return (
    <>
      <Field label={t.fields.title}>{(id) => <input id={id} value={c.title ?? ''} maxLength={80} onChange={(e) => set({ ...c, title: e.target.value })} />}</Field>
      <ListEditor
        t={t}
        max={0}
        items={photos}
        onChange={(ps) => set({ ...c, photos: ps })}
        make={() => photos[0]}
        render={(ph, setPh) => (
          <div className="photo-row">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={ph.thumb} alt="" width={56} height={56} />
            <Field label={t.caption}>{(id) => <input id={id} value={ph.caption ?? ''} maxLength={140} onChange={(e) => setPh({ ...ph, caption: e.target.value })} />}</Field>
          </div>
        )}
      />
      {photos.length < 24 && <UploadButton t={t} lang={lang} multiple onUploaded={(p) => set({ ...c, photos: [...(c.photos ?? []), p].slice(0, 24) })} />}
    </>
  );
}

function ProjectsForm({ c, set, t, lang }: { c: ProjectsContent; set: (c: ProjectsContent) => void; t: T; lang: 'en' | 'fr' }) {
  return (
    <>
      <Field label={t.fields.title}>{(id) => <input id={id} value={c.title ?? ''} maxLength={80} onChange={(e) => set({ ...c, title: e.target.value })} />}</Field>
      <ListEditor
        t={t}
        max={12}
        items={c.projects ?? []}
        onChange={(projects) => set({ ...c, projects })}
        make={() => ({ title: '', description: '', url: '' })}
        render={(p, setP) => (
          <>
            <Field label={t.fields.title}>{(id) => <input id={id} value={p.title} maxLength={80} required onChange={(e) => setP({ ...p, title: e.target.value })} />}</Field>
            <Field label={t.fields.description}>
              {(id) => <textarea id={id} value={p.description ?? ''} maxLength={400} rows={3} onChange={(e) => setP({ ...p, description: e.target.value })} />}
            </Field>
            <Field label={t.fields.url}>{(id) => <input id={id} type="url" value={p.url ?? ''} onChange={(e) => setP({ ...p, url: e.target.value })} />}</Field>
            <div className="photo-row">
              {p.image && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={p.image.thumb} alt="" width={56} height={56} />
              )}
              <UploadButton t={t} lang={lang} onUploaded={(img) => setP({ ...p, image: img })} />
              {p.image && (
                <button type="button" className="link-btn" onClick={() => setP({ ...p, image: undefined })}>
                  {t.removeItem}
                </button>
              )}
            </div>
          </>
        )}
      />
    </>
  );
}

function LinksForm({ c, set, t }: { c: LinksContent; set: (c: LinksContent) => void; t: T }) {
  return (
    <>
      <Field label={t.fields.title}>{(id) => <input id={id} value={c.title ?? ''} maxLength={80} onChange={(e) => set({ ...c, title: e.target.value })} />}</Field>
      <ListEditor
        t={t}
        max={30}
        items={c.links ?? []}
        onChange={(links) => set({ ...c, links })}
        make={() => ({ title: '', url: '' })}
        render={(l, setL) => (
          <>
            <Field label={t.fields.title}>{(id) => <input id={id} value={l.title} maxLength={80} onChange={(e) => setL({ ...l, title: e.target.value })} />}</Field>
            <Field label={t.fields.url}>{(id) => <input id={id} type="url" value={l.url} onChange={(e) => setL({ ...l, url: e.target.value })} />}</Field>
          </>
        )}
      />
    </>
  );
}

function AboutForm({ c, set, t }: { c: AboutContent; set: (c: AboutContent) => void; t: T }) {
  return (
    <>
      <Field label={t.fields.name}>{(id) => <input id={id} value={c.name ?? ''} maxLength={60} onChange={(e) => set({ ...c, name: e.target.value })} />}</Field>
      <Field label={t.fields.tagline}>{(id) => <input id={id} value={c.tagline ?? ''} maxLength={120} onChange={(e) => set({ ...c, tagline: e.target.value })} />}</Field>
      <Field label={t.fields.text}>{(id) => <textarea id={id} value={c.text ?? ''} maxLength={1500} rows={7} onChange={(e) => set({ ...c, text: e.target.value })} />}</Field>
      <Field label={t.fields.location}>{(id) => <input id={id} value={c.location ?? ''} maxLength={80} onChange={(e) => set({ ...c, location: e.target.value })} />}</Field>
    </>
  );
}

function SocialForm({ c, set, t }: { c: SocialContent; set: (c: SocialContent) => void; t: T }) {
  return (
    <>
      <Field label={t.fields.title}>{(id) => <input id={id} value={c.title ?? ''} maxLength={80} onChange={(e) => set({ ...c, title: e.target.value })} />}</Field>
      <ListEditor
        t={t}
        max={20}
        items={c.links ?? []}
        onChange={(links) => set({ ...c, links })}
        make={() => ({ network: 'instagram' as const, url: '', handle: '' })}
        render={(l, setL) => (
          <>
            <Field label={t.fields.network}>
              {(id) => (
                <select id={id} value={l.network} onChange={(e) => setL({ ...l, network: e.target.value as SocialContent['links'][number]['network'] })}>
                  {SOCIALS.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              )}
            </Field>
            <Field label={l.network === 'email' ? 'Email' : t.fields.url}>
              {(id) => <input id={id} type={l.network === 'email' ? 'email' : 'url'} value={l.url} onChange={(e) => setL({ ...l, url: e.target.value })} />}
            </Field>
            <Field label={t.fields.handle}>{(id) => <input id={id} value={l.handle ?? ''} maxLength={60} onChange={(e) => setL({ ...l, handle: e.target.value })} />}</Field>
          </>
        )}
      />
    </>
  );
}

export function ContentForm({
  category,
  hasText,
  content,
  onChange,
  t,
  lang,
}: {
  category: Category;
  hasText: boolean;
  content: unknown;
  onChange: (c: unknown) => void;
  t: T;
  lang: 'en' | 'fr';
}) {
  if (hasText) {
    const c = (content as { text?: string }) ?? {};
    return (
      <Field label={t.fields.signText}>
        {(id) => <input id={id} value={c.text ?? ''} maxLength={16} onChange={(e) => onChange({ text: e.target.value })} />}
      </Field>
    );
  }
  const c = (content ?? {}) as never;
  switch (category) {
    case 'music': return <MusicForm c={c} set={onChange} t={t} />;
    case 'photos': return <PhotosForm c={c} set={onChange} t={t} lang={lang} />;
    case 'projects': return <ProjectsForm c={c} set={onChange} t={t} lang={lang} />;
    case 'links': return <LinksForm c={c} set={onChange} t={t} />;
    case 'about': return <AboutForm c={c} set={onChange} t={t} />;
    case 'social': return <SocialForm c={c} set={onChange} t={t} />;
    default: return null;
  }
}
