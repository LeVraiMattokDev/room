import type { PixelCanvas } from '../pixel/canvas';

/** Renderer-agnostic SVG tree, turned into React elements or a string. */
export interface SNode {
  tag: string;
  attrs?: Record<string, string | number | undefined>;
  children?: SNode[];
  text?: string;
}

export function g(attrs: SNode['attrs'], children: (SNode | null | undefined | false)[]): SNode {
  return { tag: 'g', attrs, children: children.filter(Boolean) as SNode[] };
}

/** Convert a canvas into a group of colour paths. */
export function canvasNode(c: PixelCanvas, attrs?: SNode['attrs']): SNode {
  const paths = c.toPaths().map<SNode>((r) => ({
    tag: 'path',
    attrs: { d: r.d, fill: r.fill, 'fill-opacity': r.opacity },
  }));
  return { tag: 'g', attrs, children: paths };
}

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function toSvgString(n: SNode): string {
  const attrs = Object.entries(n.attrs ?? {})
    .filter(([, v]) => v !== undefined && v !== '')
    .map(([k, v]) => ` ${k}="${esc(String(v))}"`)
    .join('');
  const inner = (n.text ? esc(n.text) : '') + (n.children ?? []).map(toSvgString).join('');
  return `<${n.tag}${attrs}>${inner}</${n.tag}>`;
}
