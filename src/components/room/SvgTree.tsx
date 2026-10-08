import { createElement, type ReactElement } from 'react';
import type { SNode } from '@/lib/room/svgtree';

const camel = (k: string) => k.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase());

function styleObject(s: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const decl of s.split(';')) {
    const i = decl.indexOf(':');
    if (i < 0) continue;
    const k = decl.slice(0, i).trim();
    const v = decl.slice(i + 1).trim();
    if (!k) continue;
    out[k.startsWith('--') ? k : camel(k)] = v;
  }
  return out;
}

function props(n: SNode, key: string | number): Record<string, unknown> {
  const p: Record<string, unknown> = { key };
  for (const [k, v] of Object.entries(n.attrs ?? {})) {
    if (v === undefined) continue;
    if (k === 'class') p.className = v;
    else if (k === 'style') p.style = styleObject(String(v));
    else if (k === 'tabindex') p.tabIndex = v;
    else if (k.startsWith('data-') || k.startsWith('aria-') || k === 'xmlns') p[k] = v;
    else p[camel(k)] = v;
  }
  return p;
}

/** Render a renderer-agnostic SVG tree as React elements. */
export function renderTree(n: SNode, key: string | number = 0): ReactElement {
  if (n.tag === 'style') return createElement('style', { key, dangerouslySetInnerHTML: { __html: n.text ?? '' } });
  return createElement(n.tag, props(n, key), ...(n.children ?? []).map((c, i) => renderTree(c, i)));
}
