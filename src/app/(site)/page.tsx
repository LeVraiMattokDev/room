import type { Metadata } from 'next';
import Link from 'next/link';
import { ObjectArt } from '@/components/room/ObjectArt';
import { RoomView } from '@/components/room/RoomView';
import { getViewer } from '@/lib/auth/session';
import { appDomain } from '@/lib/env';
import { fmt } from '@/lib/i18n/dict';
import { getDict } from '@/lib/i18n/server';
import { DEMO_ROOM } from '@/lib/room/sample';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDict();
  return {
    title: { absolute: t.meta.title },
    description: t.meta.description,
    alternates: { canonical: '/' },
    openGraph: { title: t.meta.title, description: t.meta.description, images: ['/demo/og.png'] },
  };
}

const OBJECT_TYPES = ['vinyl', 'frames', 'computer', 'bookshelf', 'poster', 'phone'] as const;
const PLUS_TYPES = ['aquarium', 'arcade', 'neon-sign', 'guitar'] as const;

export default async function Home() {
  const [{ lang, t }, viewer] = await Promise.all([getDict(), getViewer()]);
  const domain = appDomain();
  return (
    <main>
      <section className="container hero">
        <h1>{t.landing.h1}</h1>
        <p className="lead">{t.landing.lead}</p>
        <div className="row">
          <Link href={viewer ? '/edit' : '/signup'} className="btn">
            {viewer ? t.nav.editor : t.landing.ctaPrimary}
          </Link>
          <Link href="/demo" className="btn btn-ghost">{t.landing.ctaSecondary}</Link>
        </div>
      </section>

      <section className="hero-room" aria-label={t.nav.demo}>
        <div className="hero-room-frame">
          <RoomView room={DEMO_ROOM} lang={lang} fit="width" />
        </div>
        <p className="mono muted hero-url">{domain}/mila</p>
      </section>

      <section className="container section how">
        <h2>{t.landing.howTitle}</h2>
        <ol className="steps">
          {t.landing.how.map(([title, text], i) => (
            <li key={i}>
              <span className="step-n" aria-hidden>{i + 1}</span>
              <h3>{title}</h3>
              <p className="muted">{fmt(text, { domain })}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="container section">
        <h2>{t.landing.objectsTitle}</h2>
        <ul className="object-list">
          {t.landing.objects.map(([name, what], i) => (
            <li key={name}>
              <ObjectArt type={OBJECT_TYPES[i]} size={88} />
              <div>
                <h3>{name}</h3>
                <p className="muted">{what}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="container section plus-band px-panel">
        <div className="plus-copy">
          <h2>{t.landing.plusTitle}</h2>
          <p className="muted">{t.landing.plusText}</p>
          <Link href="/pricing" className="btn btn-ghost">{t.landing.plusCta}</Link>
        </div>
        <div className="plus-objects" aria-hidden>
          {PLUS_TYPES.map((type) => (
            <ObjectArt key={type} type={type} size={104} />
          ))}
        </div>
      </section>

      <section className="container section faq">
        <h2>{t.landing.faqTitle}</h2>
        {t.landing.faq.map(([q, a]) => (
          <details key={q}>
            <summary>{q}</summary>
            <p className="muted">{a}</p>
          </details>
        ))}
      </section>
    </main>
  );
}
