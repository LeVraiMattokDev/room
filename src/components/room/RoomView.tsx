import { dict } from '@/lib/i18n/dict';
import { getObjectDef } from '@/lib/room/registry';
import { buildScene, objectLabel } from '@/lib/room/scene';
import type { Lang, RoomData } from '@/lib/room/types';
import { RoomStage, type StageObject } from './RoomStage';
import { renderTree } from './SvgTree';

/** Server-rendered room: the SVG is built on the server, interactivity is a thin client layer. */
export function RoomView({ room, lang, track, fit }: { room: RoomData; lang: Lang; track?: string; fit?: 'viewport' | 'width' }) {
  const scene = buildScene(room, { lang, interactive: true });
  const objects: StageObject[] = room.objects.flatMap((o) => {
    const def = getObjectDef(o.type);
    if (!def) return [];
    return [{ id: o.id, type: o.type, category: def.category, label: objectLabel(o, lang), content: o.content ?? null }];
  });
  return (
    <RoomStage objects={objects} t={dict(lang).room} track={track} fit={fit}>
      {renderTree(scene)}
    </RoomStage>
  );
}
