import { dict } from '@/lib/i18n/dict';
import { getObjectDef } from '@/lib/room/registry';
import { buildScene, objectLabel } from '@/lib/room/scene';
import type { Lang, RoomData } from '@/lib/room/types';
import { ObjectArt } from './ObjectArt';
import { RoomStage, type InventoryItem, type StageObject } from './RoomStage';
import { renderTree } from './SvgTree';

/** Server-rendered room: the SVG is built on the server, interactivity is a thin client layer. */
export function RoomView({ room, lang, track, fit, inventory }: { room: RoomData; lang: Lang; track?: string; fit?: 'viewport' | 'width'; inventory?: boolean }) {
  const scene = buildScene(room, { lang, interactive: true });
  const objects: StageObject[] = room.objects.flatMap((o) => {
    const def = getObjectDef(o.type);
    if (!def) return [];
    return [{ id: o.id, type: o.type, category: def.category, label: objectLabel(o, lang), content: o.content ?? null }];
  });
  const ORDER = ['about', 'music', 'photos', 'projects', 'links', 'social'];
  const rank = (id: string) => ORDER.indexOf(objects.find((x) => x.id === id)?.category ?? '');
  const items: InventoryItem[] | undefined = inventory
    ? [...room.objects].sort((a, b) => rank(a.id) - rank(b.id)).flatMap((o) => {
        const so = objects.find((x) => x.id === o.id);
        if (!so || so.category === 'decor') return [];
        return [{ id: o.id, label: so.label, art: <ObjectArt type={o.type} variant={o.variant} theme={room.theme} content={o.content} size={56} /> }];
      })
    : undefined;
  return (
    <RoomStage objects={objects} t={dict(lang).room} track={track} fit={fit} inventory={items}>
      {renderTree(scene)}
    </RoomStage>
  );
}
