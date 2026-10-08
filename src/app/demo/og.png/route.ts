import { renderRoomPng } from '@/lib/og';
import { DEMO_ROOM } from '@/lib/room/sample';

let cached: Buffer | null = null;

export async function GET() {
  cached ??= await renderRoomPng(DEMO_ROOM, 'Room');
  return new Response(new Uint8Array(cached), {
    headers: { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=86400' },
  });
}
