import 'server-only';
import sharp from 'sharp';
import { PixelCanvas, withAlpha } from './pixel/canvas';
import { drawText, fitText, textWidth } from './pixel/font';
import { NIGHT } from './pixel/palette';
import { buildScene } from './room/scene';
import { canvasNode, toSvgString } from './room/svgtree';
import { ROOM_H, ROOM_W, type RoomData } from './room/types';

/** 1200×630 share image: the room (static frame), upscaled with nearest-neighbour, plus a name tag. */
export async function renderRoomPng(room: RoomData, caption?: string): Promise<Buffer> {
  const scene = buildScene(room, { lang: 'en', interactive: false });
  if (caption) {
    const text = fitText(caption, 140);
    const w = textWidth(text) + 10;
    const tag = new PixelCanvas(ROOM_W, ROOM_H);
    const x = 16, y = ROOM_H - 30; // inside the 1200×630 crop
    tag.rect(x, y, w, 11, withAlpha(NIGHT.ink, 0.88));
    tag.hline(x + 1, y - 1, w - 2, NIGHT.gold).hline(x + 1, y + 11, w - 2, NIGHT.gold);
    tag.vline(x - 1, y, 11, NIGHT.gold).vline(x + w, y, 11, NIGHT.gold);
    drawText(tag, text, x + 5, y + 3, NIGHT.cream);
    scene.children = [...(scene.children ?? []), canvasNode(tag)];
  }
  const svg = toSvgString(scene);
  const scale = 4; // 1280×720, then crop to 1200×630
  return sharp(Buffer.from(svg), { density: 72 })
    .resize(ROOM_W * scale, ROOM_H * scale, { kernel: 'nearest' })
    .extract({ left: 40, top: 45, width: 1200, height: 630 })
    .png({ compressionLevel: 9, palette: true, colors: 256 })
    .toBuffer();
}
