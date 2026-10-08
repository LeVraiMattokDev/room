import type { Metadata } from 'next';
import Link from 'next/link';
import { RoomView } from '@/components/room/RoomView';
import { getDict } from '@/lib/i18n/server';
import { DEMO_ROOM } from '@/lib/room/sample';

export const metadata: Metadata = {
  title: 'Demo room',
  openGraph: { images: ['/demo/og.png'] },
};

export default async function DemoPage() {
  const { lang, t } = await getDict();
  return (
    <main className="public-room">
      <header className="public-head">
        <h1>Mila</h1>
        <p>{lang === 'fr' ? 'Room de démonstration' : 'Demo room'}</p>
      </header>
      <RoomView room={DEMO_ROOM} lang={lang} inventory />
      <div className="public-bar">
        <p className="public-name">
          mila
          <small>{lang === 'fr' ? 'Room de démonstration' : 'Demo room'}</small>
        </p>
        <Link href="/signup" className="btn btn-sm">
          {t.nav.signup}
        </Link>
      </div>
    </main>
  );
}
