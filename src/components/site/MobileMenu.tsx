'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState, type ReactNode } from 'react';

export interface MenuItem {
  href: string;
  label: string;
}

/** Small-screen navigation: a menu button that opens a full-width sheet. */
export function MobileMenu({ items, label, closeLabel, extra }: { items: MenuItem[]; label: string; closeLabel: string; extra?: ReactNode }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const btn = useRef<HTMLButtonElement>(null);

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        btn.current?.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open]);

  return (
    <div className="mnav">
      <button ref={btn} type="button" className="mnav-btn" aria-expanded={open} aria-controls="mnav-sheet" onClick={() => setOpen((v) => !v)}>
        <svg width="18" height="18" viewBox="0 0 9 9" shapeRendering="crispEdges" aria-hidden>
          {open ? (
            <path d="M1 1h1v1H1zM2 2h1v1H2zM3 3h1v1H3zM4 4h1v1H4zM5 5h1v1H5zM6 6h1v1H6zM7 7h1v1H7zM7 1h1v1H7zM6 2h1v1H6zM5 3h1v1H5zM3 5h1v1H3zM2 6h1v1H2zM1 7h1v1H1z" fill="currentColor" />
          ) : (
            <path d="M0 1h9v1H0zM0 4h9v1H0zM0 7h9v1H0z" fill="currentColor" />
          )}
        </svg>
        <span className="sr-only">{open ? closeLabel : label}</span>
      </button>
      {open && (
        <div id="mnav-sheet" className="mnav-sheet">
          <nav aria-label={label}>
            <ul>
              {items.map((i) => (
                <li key={i.href}>
                  <Link href={i.href} aria-current={pathname === i.href ? 'page' : undefined}>
                    {i.label}
                  </Link>
                </li>
              ))}
            </ul>
            {extra}
          </nav>
        </div>
      )}
    </div>
  );
}
