'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import type { Dict } from '@/lib/i18n/dict';
import type { Category } from '@/lib/room/types';
import { RoomPanel } from './RoomPanel';

export interface StageObject {
  id: string;
  type: string;
  category: Category;
  label: string;
  content: unknown;
}

export interface InventoryItem {
  id: string;
  label: string;
  art: ReactNode;
}

interface Props {
  children: ReactNode;
  /** Object list shown under the room on small screens (tap to open). */
  inventory?: InventoryItem[];
  objects: StageObject[];
  t: Dict['room'];
  /** Username for visit tracking; omit on demo/editor previews. */
  track?: string;
  /** Fit the stage to the viewport height (public room) or the parent width (embeds). */
  fit?: 'viewport' | 'width';
}

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function RoomStage({ children, objects, t, track, fit = 'viewport', inventory }: Props) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [hot, setHot] = useState<{ id: string; x: number; y: number } | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [touch, setTouch] = useState(false);
  const [scrollable, setScrollable] = useState(false);
  const [swiped, setSwiped] = useState(false);
  const lastFocus = useRef<HTMLElement | null>(null);
  const byId = useRef(new Map<string, StageObject>());
  byId.current = new Map(objects.map((o) => [o.id, o]));

  // ── parallax (mouse + gyroscope), eased with rAF ──
  useEffect(() => {
    const stage = stageRef.current;
    const svg = stage?.querySelector('svg');
    if (!stage || !svg || prefersReducedMotion()) return;
    let tx = 0, ty = 0, cx = 0, cy = 0, raf = 0, running = false;
    const tick = () => {
      cx += (tx - cx) * 0.06;
      cy += (ty - cy) * 0.06;
      svg.style.setProperty('--px', cx.toFixed(4));
      svg.style.setProperty('--py', cy.toFixed(4));
      if (Math.abs(tx - cx) > 0.001 || Math.abs(ty - cy) > 0.001) raf = requestAnimationFrame(tick);
      else running = false;
    };
    const kick = () => {
      if (!running) {
        running = true;
        raf = requestAnimationFrame(tick);
      }
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      tx = Math.max(-1, Math.min(1, (e.clientX / window.innerWidth) * 2 - 1));
      ty = Math.max(-1, Math.min(1, (e.clientY / window.innerHeight) * 2 - 1));
      kick();
    };
    let base: { b: number; g: number } | null = null;
    const onTilt = (e: DeviceOrientationEvent) => {
      if (e.beta == null || e.gamma == null) return;
      base ??= { b: e.beta, g: e.gamma };
      tx = Math.max(-1, Math.min(1, (e.gamma - base.g) / 20));
      ty = Math.max(-1, Math.min(1, (e.beta - base.b) / 20));
      kick();
    };
    const onLeave = () => {
      tx = 0;
      ty = 0;
      kick();
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerleave', onLeave);
    window.addEventListener('deviceorientation', onTilt);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('deviceorientation', onTilt);
    };
  }, []);

  // iOS asks permission for motion sensors on the first user gesture.
  const askMotion = useCallback(() => {
    const D = (globalThis as { DeviceOrientationEvent?: { requestPermission?: () => Promise<string> } }).DeviceOrientationEvent;
    if (D?.requestPermission && !prefersReducedMotion()) D.requestPermission().catch(() => {});
  }, []);

  // ── centre the window on narrow screens ──
  useEffect(() => {
    const sc = scrollerRef.current;
    if (!sc) return;
    setTouch(window.matchMedia('(hover: none)').matches);
    const fits = () => setScrollable(sc.scrollWidth > sc.clientWidth + 4);
    fits();
    if (sc.scrollWidth > sc.clientWidth) sc.scrollLeft = (sc.scrollWidth - sc.clientWidth) / 2;
    // hide the hint on a real interaction, not on the programmatic centring above
    const onScroll = () => setSwiped(true);
    const events = ['touchstart', 'pointerdown', 'wheel'] as const;
    events.forEach((ev) => sc.addEventListener(ev, onScroll, { passive: true, once: true }));
    window.addEventListener('resize', fits);
    return () => {
      events.forEach((ev) => sc.removeEventListener(ev, onScroll));
      window.removeEventListener('resize', fits);
    };
  }, []);

  /** Bring an object into view (inventory taps) and make it glow briefly. */
  const focusObject = useCallback((id: string) => {
    const sc = scrollerRef.current;
    const el = stageRef.current?.querySelector<SVGGElement>(`.rm-obj[data-id="${CSS.escape(id)}"]`);
    if (!sc || !el) return el ?? null;
    const r = el.getBoundingClientRect();
    const s = sc.getBoundingClientRect();
    sc.scrollTo({ left: sc.scrollLeft + r.left - s.left - (s.width - r.width) / 2, behavior: 'smooth' });
    el.classList.add('is-hot');
    setTimeout(() => el.classList.remove('is-hot'), 1600);
    return el;
  }, []);

  // ── visit beacon ──
  useEffect(() => {
    if (!track) return;
    const body = JSON.stringify({ username: track });
    navigator.sendBeacon?.('/api/visit', new Blob([body], { type: 'application/json' }));
  }, [track]);

  const objectEl = (target: EventTarget | null) => (target as Element | null)?.closest?.('.rm-obj') as SVGGElement | null;

  const showLabel = useCallback((el: SVGGElement) => {
    const stage = stageRef.current;
    const id = el.dataset.id;
    if (!stage || !id || !byId.current.has(id)) return;
    const r = el.getBoundingClientRect();
    const s = stage.getBoundingClientRect();
    setHot({ id, x: r.left - s.left + r.width / 2, y: r.top - s.top });
  }, []);

  const openObject = useCallback(
    (id: string, from: Element | null) => {
      const o = byId.current.get(id);
      if (!o || o.category === 'decor') return;
      lastFocus.current = from as HTMLElement | null;
      setOpen(id);
      setHot(null);
      if (track) {
        const body = JSON.stringify({ username: track, object: o.type });
        navigator.sendBeacon?.('/api/visit', new Blob([body], { type: 'application/json' }));
      }
    },
    [track],
  );

  const close = useCallback(() => {
    setOpen(null);
    // return focus to the object that opened the panel
    const el = lastFocus.current;
    if (el && 'focus' in el) (el as unknown as SVGGElement).focus?.();
  }, []);

  const opened = open ? byId.current.get(open) : undefined;
  const hotObj = hot ? byId.current.get(hot.id) : undefined;

  return (
    <div className={`room-shell fit-${fit}`}>
      <div className="room-scroller" ref={scrollerRef}>
        <div
          className="room-stage"
          ref={stageRef}
          onPointerOver={(e) => {
            const el = objectEl(e.target);
            if (el && e.pointerType === 'mouse') showLabel(el);
          }}
          onPointerOut={(e) => {
            const el = objectEl(e.target);
            const to = objectEl(e.relatedTarget);
            if (el && el !== to) setHot(null);
          }}
          onFocus={(e) => {
            const el = objectEl(e.target);
            if (el) showLabel(el);
          }}
          onBlur={() => setHot(null)}
          onClick={(e) => {
            askMotion();
            const el = objectEl(e.target);
            if (el?.dataset.id) openObject(el.dataset.id, el);
          }}
          onKeyDown={(e) => {
            if (e.key !== 'Enter' && e.key !== ' ') return;
            const el = objectEl(e.target);
            if (el?.dataset.id) {
              e.preventDefault();
              openObject(el.dataset.id, el);
            }
          }}
        >
          {children}
          {hot && hotObj && (
            <div className="room-label" style={{ left: hot.x, top: hot.y }} aria-hidden>
              {hotObj.label}
            </div>
          )}
        </div>
      </div>
      {scrollable && !swiped && (
        <p className="swipe-hint" aria-hidden>
          <span>←</span> {t.swipe} <span>→</span>
        </p>
      )}
      <p className="room-hint" aria-hidden>
        {touch ? t.hintTouch : t.hint}
      </p>
      {inventory && inventory.length > 0 && (
        <section className="inventory" aria-label={t.inside}>
          <h2 className="inventory-title">{t.inside}</h2>
          <ul>
            {inventory.map((it) => (
              <li key={it.id}>
                <button type="button" onClick={(e) => openObject(it.id, focusObject(it.id) ?? e.currentTarget)}>
                  <span className="inventory-art">{it.art}</span>
                  <span className="inventory-label">{it.label}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
      {/* Accessible list of objects, for screen readers and keyboard users who prefer it */}
      <nav className="sr-only" aria-label={t.objects}>
        <ul>
          {objects
            .filter((o) => o.category !== 'decor')
            .map((o) => (
              <li key={o.id}>
                <button type="button" onClick={(e) => openObject(o.id, e.currentTarget)}>
                  {o.label}
                </button>
              </li>
            ))}
        </ul>
      </nav>
      {opened && <RoomPanel object={opened} t={t} onClose={close} />}
    </div>
  );
}
