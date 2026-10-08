import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, permanentRedirect } from 'next/navigation';
import { RoomView } from '@/components/room/RoomView';
import { Logo } from '@/components/site/Logo';
import { getDict } from '@/lib/i18n/server';
import { loadPublicRoom } from '@/lib/services/public';

type Props = { params: Promise<{ username: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { username } = await params;
  const data = await loadPublicRoom(decodeURIComponent(username));
  if (!data) return { title: 'Room', robots: { index: false } };
  const title = data.name === data.user.username ? `@${data.user.username}` : `${data.name} (@${data.user.username})`;
  const description = data.tagline || data.bio.slice(0, 160) || `${data.name}'s room.`;
  return {
    title,
    description,
    alternates: { canonical: `/${data.user.username}` },
    openGraph: { title, description, type: 'profile', url: `/${data.user.username}` },
    twitter: { card: 'summary_large_image', title, description },
  };
}

export default async function PublicRoomPage({ params }: Props) {
  const { username: raw } = await params;
  const username = decodeURIComponent(raw);
  if (username !== username.toLowerCase()) permanentRedirect(`/${username.toLowerCase()}`);
  const data = await loadPublicRoom(username);
  if (!data) notFound();
  const { lang, t } = await getDict();
  return (
    <main className="public-room">
      <header className="public-head">
        <h1>{data.name}</h1>
        {data.tagline && <p>{data.tagline}</p>}
      </header>
      <RoomView room={data.room} lang={lang} track={data.user.username} inventory />
      <div className="public-bar">
        <p className="public-name">
          {data.name}
          {data.tagline && <small>{data.tagline}</small>}
        </p>
        {!data.plus && (
          <Link href="/" className="badge">
            <Logo scale={2} />
            <span>{t.room.madeWith}</span>
          </Link>
        )}
      </div>
    </main>
  );
}
