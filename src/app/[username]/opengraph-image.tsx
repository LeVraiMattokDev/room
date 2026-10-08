import { renderRoomPng } from '@/lib/og';
import { loadPublicRoom } from '@/lib/services/public';

export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
export const alt = 'A pixel-art room';

export default async function Image({ params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  const data = await loadPublicRoom(decodeURIComponent(username));
  if (!data) return new Response('Not found', { status: 404 });
  const png = await renderRoomPng(data.room, `@${data.user.username}`);
  return new Response(new Uint8Array(png), {
    headers: { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=600, stale-while-revalidate=86400' },
  });
}
