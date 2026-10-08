import Link from 'next/link';

/** Replace {terms}/{privacy}/{sales} placeholders with links to the legal pages. */
export function withLegalLinks(text: string, labels: Record<string, string>) {
  return text.split(/(\{\w+\})/).map((part, i) => {
    const m = part.match(/^\{(terms|privacy|sales)\}$/);
    if (!m) return part;
    return (
      <Link key={i} href={`/legal/${m[1]}`} target="_blank">
        {labels[m[1]]}
      </Link>
    );
  });
}
