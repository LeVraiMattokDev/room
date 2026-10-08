import Link from 'next/link';
import { getDict } from '@/lib/i18n/server';

export default async function RoomNotFound() {
  const { t } = await getDict();
  return (
    <main className="narrow auth-page" style={{ minHeight: '100svh', alignContent: 'center' }}>
      <h1>{t.room.notFoundTitle}</h1>
      <p className="muted">{t.room.notFoundText}</p>
      <p>
        <Link href="/signup" className="btn">{t.room.notFoundCta}</Link>
      </p>
    </main>
  );
}
