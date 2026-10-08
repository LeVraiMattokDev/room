import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { getDict } from '@/lib/i18n/server';
import { LEGAL_DOCS, LEGAL_UPDATED, legalText, operator, type LegalDoc } from '@/lib/legal';

type Props = { params: Promise<{ doc: string }> };

const isDoc = (d: string): d is LegalDoc => (LEGAL_DOCS as string[]).includes(d);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { doc } = await params;
  if (!isDoc(doc)) return {};
  const { lang } = await getDict();
  const t = legalText(doc, lang);
  return { title: t.title, description: t.intro, alternates: { canonical: `/legal/${doc}` } };
}

export default async function LegalPage({ params }: Props) {
  const { doc } = await params;
  if (!isDoc(doc)) notFound();
  const { lang, t } = await getDict();
  const text = legalText(doc, lang);
  const op = operator();
  const todo = (what: string) => <mark className="todo">[{t.legal.todo} : {what}]</mark>;
  const email = op.email ?? null;
  const fill = (s: string) => {
    const parts = s
      .replace(/\{priceMonth\}/g, process.env.DISPLAY_PRICE_MONTHLY ?? '2 €')
      .replace(/\{priceYear\}/g, process.env.DISPLAY_PRICE_YEARLY ?? '20 €')
      .split('{email}');
    return parts.flatMap((p, i) =>
      i === 0 ? [p] : [email ? <a key={i} href={`mailto:${email}`}>{email}</a> : <span key={i}>{todo('email')}</span>, p],
    );
  };
  const date = new Date(LEGAL_UPDATED).toLocaleDateString(lang === 'fr' ? 'fr-CH' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

  return (
    <main className="container legal">
      <nav className="legal-tabs" aria-label={t.legal.footer}>
        {LEGAL_DOCS.map((d) => (
          <Link key={d} href={`/legal/${d}`} aria-current={d === doc ? 'page' : undefined}>
            {d === 'terms' ? t.legal.termsShort : d === 'sales' ? t.legal.salesShort : t.legal.privacyShort}
          </Link>
        ))}
      </nav>
      <h1>{text.title}</h1>
      <p className="muted">
        {t.legal.updated} : {date}
      </p>
      <section className="px-panel legal-operator">
        <h2>{t.legal.operator}</h2>
        <p>{op.name ?? todo(lang === 'fr' ? 'nom ou raison sociale' : 'name or company')}</p>
        <p>{op.address ?? todo(lang === 'fr' ? 'adresse postale' : 'postal address')}</p>
        <p>{email ? <a href={`mailto:${email}`}>{email}</a> : todo('email')}</p>
      </section>
      <p className="lead">{text.intro}</p>
      {text.sections.map((s) => (
        <section key={s.h} className="legal-section">
          <h2>{s.h}</h2>
          {s.p?.map((p, i) => <p key={i}>{fill(p)}</p>)}
          {s.list && (
            <ul>
              {s.list.map((li, i) => (
                <li key={i}>{fill(li)}</li>
              ))}
            </ul>
          )}
        </section>
      ))}
    </main>
  );
}
