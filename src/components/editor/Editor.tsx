'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from 'react';
import { saveRoomAction } from '@/app/actions/room';
import type { Dict } from '@/lib/i18n/dict';
import { emptyContent } from '@/lib/room/content';
import { getArt } from '@/lib/room/scene';
import { getTheme } from '@/lib/room/themes';
import { FLOOR_Y, ROOM_H, ROOM_W, type Category, type Layer, type Lang, type PlacedObject, type RoomData } from '@/lib/room/types';
import { Logo } from '../site/Logo';
import { ContentForm } from './ContentForms';
import { EditorStage, ObjectThumb } from './EditorStage';

export interface CatalogItem {
  type: string;
  name: string;
  label: string;
  category: Category;
  layer: Layer;
  premium: boolean;
  hasText: boolean;
  max: number | null;
  variants: { id: string; name: string; premium: boolean }[];
}

interface ThemeItem {
  id: string;
  name: string;
  premium: boolean;
  swatch: [string, string, string];
}

interface Props {
  roomId: string;
  initial: RoomData;
  plus: boolean;
  username: string;
  domain: string;
  lang: Lang;
  t: Dict['editor'];
  tRoom: Dict['room'];
  catalog: CatalogItem[];
  themes: ThemeItem[];
}

type Status = 'clean' | 'dirty' | 'saving' | 'saved' | 'error';

const newId = (type: string) => `${type}-${Math.random().toString(36).slice(2, 8)}`;

export function Editor({ roomId, initial, plus, username, domain, lang, t, catalog, themes }: Props) {
  const [room, setRoom] = useState<RoomData>(initial);
  const [selected, setSelected] = useState<string | null>(null);
  const [tab, setTab] = useState<'add' | 'theme'>('add');
  const [zoom, setZoom] = useState(false);
  const [status, setStatus] = useState<Status>('clean');
  const [error, setError] = useState<string | null>(null);
  const [, startSave] = useTransition();
  const history = useRef<RoomData[]>([]);
  const byType = useMemo(() => new Map(catalog.map((c) => [c.type, c])), [catalog]);

  const isPremium = useCallback(
    (o: PlacedObject) => {
      const c = byType.get(o.type);
      return !!c?.premium || !!c?.variants.find((v) => v.id === o.variant)?.premium;
    },
    [byType],
  );
  /** Premium items a free user keeps from an earlier subscription: visible here, hidden from visitors. */
  const hiddenIds = useMemo(() => new Set(plus ? [] : room.objects.filter(isPremium).map((o) => o.id)), [plus, room.objects, isPremium]);

  const update = useCallback((fn: (r: RoomData) => RoomData, snapshot = true) => {
    setRoom((r) => {
      if (snapshot) history.current = [...history.current.slice(-40), r];
      return fn(r);
    });
    setStatus('dirty');
  }, []);

  const updateObject = useCallback(
    (id: string, patch: Partial<PlacedObject>, snapshot = true) =>
      update((r) => ({ ...r, objects: r.objects.map((o) => (o.id === id ? { ...o, ...patch } : o)) }), snapshot),
    [update],
  );

  const save = useCallback(() => {
    setStatus('saving');
    setError(null);
    startSave(async () => {
      const res = await saveRoomAction(roomId, room);
      if (res.ok) setStatus('saved');
      else {
        setStatus('error');
        setError(res.error === 'premium' ? t.plusLocked : res.detail && res.error.startsWith('invalid') ? res.detail : res.error);
      }
    });
  }, [room, roomId, t.plusLocked]);

  // warn before leaving with unsaved changes; Ctrl/Cmd+S saves
  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (status === 'dirty' || status === 'error') e.preventDefault();
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [status]);

  const sel = room.objects.find((o) => o.id === selected) ?? null;
  const selDef = sel ? byType.get(sel.type) : undefined;

  const addObject = (c: CatalogItem) => {
    const theme = getTheme(room.theme);
    const variant = c.variants.find((v) => plus || !v.premium) ?? c.variants[0];
    const probe: PlacedObject = { id: 'probe', type: c.type, variant: variant.id, x: 0, y: 0 };
    const art = getArt(probe, theme);
    const w = art?.w ?? 20, h = art?.h ?? 20;
    const x = Math.round((ROOM_W - w) / 2 / 2) * 2;
    const y = c.layer === 'wall' ? 26 : c.layer === 'front' ? ROOM_H - h : Math.min(FLOOR_Y + 14, ROOM_H - 2) - h;
    const o: PlacedObject = {
      id: newId(c.type),
      type: c.type,
      variant: variant.id,
      x,
      y: Math.round(y / 2) * 2,
      ...(c.hasText ? { content: { text: username.slice(0, 16) } } : c.category !== 'decor' ? { content: emptyContent(c.category) } : {}),
    };
    update((r) => ({ ...r, objects: [...r.objects, o] }));
    setSelected(o.id);
  };

  const remove = (id: string) => {
    update((r) => ({ ...r, objects: r.objects.filter((o) => o.id !== id) }));
    setSelected(null);
  };

  const duplicate = (o: PlacedObject) => {
    const copy = { ...o, id: newId(o.type), x: Math.min(ROOM_W - 8, o.x + 8) };
    update((r) => ({ ...r, objects: [...r.objects, copy] }));
    setSelected(copy.id);
  };

  const undo = useCallback(() => {
    const prev = history.current.pop();
    if (prev) {
      setRoom(prev);
      setStatus('dirty');
    }
  }, []);

  // keyboard: arrows move, Delete removes, Ctrl+Z undo, Ctrl+S save, Escape deselects
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement).tagName;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        save();
        return;
      }
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        undo();
        return;
      }
      if (!sel) return;
      const step = e.shiftKey ? 8 : 1;
      const d: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
      if (d[e.key]) {
        e.preventDefault();
        updateObject(sel.id, { x: sel.x + d[e.key][0], y: sel.y + d[e.key][1] });
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        remove(sel.id);
      } else if (e.key === 'Escape') setSelected(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const countOf = (type: string) => room.objects.filter((o) => o.type === type).length;

  return (
    <div className="editor">
      <header className="editor-bar">
        <Link href="/" className="logo" aria-label="Room">
          <Logo scale={3} />
        </Link>
        <a className="mono editor-url" href={`/${username}`} target="_blank" rel="noopener">
          {domain}/{username}
        </a>
        <div className="editor-actions">
          <span className={`save-status ${status}`} aria-live="polite">
            {status === 'dirty' ? t.unsaved : status === 'saving' ? t.saving : status === 'saved' ? t.saved : status === 'error' ? error : ''}
          </span>
          <Link href="/account" className="btn btn-ghost btn-sm icon-only" aria-label={t.account} title={t.account}>
            <svg width="14" height="14" viewBox="0 0 7 7" shapeRendering="crispEdges" aria-hidden>
              <path d="M2 0h3v1H2zM1 1h5v1H1zM1 2h1v1H1zM5 2h1v1H5zM1 3h5v1H1zM0 5h7v1H0zM0 6h7v1H0z" fill="currentColor" />
            </svg>
          </Link>
          <a href={`/${username}`} target="_blank" rel="noopener" className="btn btn-ghost btn-sm">
            <span className="hide-sm">{t.viewRoom}</span>
            <span className="show-sm" aria-hidden>↗</span>
          </a>
          <button type="button" className="btn btn-sm" onClick={save} disabled={status === 'saving' || status === 'clean' || status === 'saved'}>
            {status === 'saving' ? t.saving : t.save}
          </button>
        </div>
      </header>

      <div className="editor-main">
        <div className="editor-stage-wrap">
          <div className={`editor-stage${zoom ? ' is-zoomed' : ''}`}>
            <EditorStage
              room={room}
              selected={selected}
              lang={lang}
              hiddenIds={hiddenIds}
              onSelect={setSelected}
              onDragStart={() => {
                history.current = [...history.current.slice(-40), room];
              }}
              onMove={(id, x, y) => updateObject(id, { x, y }, false)}
            />
          </div>
          <div className="editor-stage-tools">
            <p className="hint editor-hint">{sel ? t.bringFront : t.selectHint}</p>
            <button type="button" className="btn btn-ghost btn-sm zoom-btn" onClick={() => setZoom((z) => !z)} aria-pressed={zoom}>
              {zoom ? `− ${t.zoomOut}` : `+ ${t.zoomIn}`}
            </button>
          </div>
          {!plus && hiddenIds.size > 0 && <p className="hint">{t.premiumHidden}</p>}
        </div>

        <aside className="editor-side px-panel">
          {sel && selDef ? (
            <div className="inspector">
              <div className="inspector-head">
                <button type="button" className="link-btn" onClick={() => setSelected(null)}>
                  ← {t.objects}
                </button>
                <h2>{selDef.name}</h2>
                {hiddenIds.has(sel.id) && <p className="chip">{t.plusLocked}</p>}
              </div>

              <div className="field">
                <span className="label">{t.variant}</span>
                <div className="variant-grid">
                  {selDef.variants.map((v) => {
                    const locked = v.premium && !plus;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        className={`variant ${sel.variant === v.id ? 'is-on' : ''}`}
                        disabled={locked}
                        title={locked ? t.plusLocked : v.name}
                        onClick={() => updateObject(sel.id, { variant: v.id })}
                      >
                        <ObjectThumb type={sel.type} variant={v.id} themeId={room.theme} size={48} />
                        <span>{v.name}</span>
                        {v.premium && <span className="plus-tag">+</span>}
                      </button>
                    );
                  })}
                </div>
              </div>

              {selDef.category !== 'decor' && (
                <div className="field">
                  <label htmlFor="obj-label">{t.label}</label>
                  <input id="obj-label" value={sel.label ?? ''} placeholder={selDef.label} maxLength={40} onChange={(e) => updateObject(sel.id, { label: e.target.value || undefined })} />
                </div>
              )}

              <div className="field">
                <span className="label">{t.nudge}</span>
                <div className="dpad" role="group" aria-label={t.nudge}>
                  {(
                    [
                      ['←', -2, 0],
                      ['↑', 0, -2],
                      ['↓', 0, 2],
                      ['→', 2, 0],
                    ] as const
                  ).map(([label, dx, dy]) => (
                    <button
                      key={label}
                      type="button"
                      className="icon-btn"
                      aria-label={`${t.nudge} ${label}`}
                      onClick={() => updateObject(sel.id, { x: sel.x + dx, y: sel.y + dy })}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="inspector-tools">
                <label className="check">
                  <input type="checkbox" checked={!!sel.flip} onChange={(e) => updateObject(sel.id, { flip: e.target.checked || undefined })} />
                  {t.flip}
                </label>
                {(!selDef.max || countOf(sel.type) < selDef.max) && (
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => duplicate(sel)}>
                    {t.duplicate}
                  </button>
                )}
                <button type="button" className="btn btn-danger btn-sm" onClick={() => remove(sel.id)}>
                  {t.remove}
                </button>
              </div>

              {(selDef.category !== 'decor' || selDef.hasText) && (
                <section className="inspector-content">
                  <h3>{t.content}</h3>
                  <ContentForm
                    category={selDef.category}
                    hasText={selDef.hasText}
                    content={sel.content}
                    lang={lang}
                    t={t}
                    onChange={(content) => updateObject(sel.id, { content }, false)}
                  />
                </section>
              )}
            </div>
          ) : (
            <>
              <div className="tabs" role="tablist">
                <button type="button" role="tab" aria-selected={tab === 'add'} className={tab === 'add' ? 'is-on' : ''} onClick={() => setTab('add')}>
                  {t.add}
                </button>
                <button type="button" role="tab" aria-selected={tab === 'theme'} className={tab === 'theme' ? 'is-on' : ''} onClick={() => setTab('theme')}>
                  {t.theme}
                </button>
              </div>
              {tab === 'add' ? (
                <ul className="catalog">
                  {catalog.map((c) => {
                    const locked = c.premium && !plus;
                    const full = c.max !== null && countOf(c.type) >= c.max;
                    return (
                      <li key={c.type}>
                        <button type="button" className="catalog-item" disabled={locked || full} onClick={() => addObject(c)} title={locked ? t.plusLocked : full ? t.limit : c.name}>
                          <ObjectThumb type={c.type} themeId={room.theme} />
                          <span className="catalog-name">{c.name}</span>
                          <span className="catalog-meta">{locked ? t.plusLocked : full ? t.limit : c.label}</span>
                          {c.premium && <span className="plus-tag">+</span>}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <ul className="themes">
                  {themes.map((th) => {
                    const locked = th.premium && !plus && room.theme !== th.id;
                    return (
                      <li key={th.id}>
                        <button
                          type="button"
                          className={`theme-item ${room.theme === th.id ? 'is-on' : ''}`}
                          disabled={locked}
                          onClick={() => update((r) => ({ ...r, theme: th.id }))}
                        >
                          <span className="swatch">
                            {th.swatch.map((s, i) => (
                              <span key={i} style={{ background: s }} />
                            ))}
                          </span>
                          <span>{th.name}</span>
                          {th.premium && <span className="plus-tag">{locked ? t.plusLocked : '+'}</span>}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
              {!plus && (
                <Link href="/pricing" className="btn btn-ghost btn-sm upsell">
                  Room+ →
                </Link>
              )}
            </>
          )}
        </aside>
      </div>
    </div>
  );
}
