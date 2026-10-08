import type { Metadata } from 'next';
import { Editor, type CatalogItem } from '@/components/editor/Editor';
import { requireViewer } from '@/lib/auth/session';
import { appDomain } from '@/lib/env';
import { getDict } from '@/lib/i18n/server';
import { OBJECTS } from '@/lib/room/registry';
import { THEMES } from '@/lib/room/themes';
import { getRoomForUser } from '@/lib/services/rooms';

export const metadata: Metadata = { title: 'Editor', robots: { index: false } };

export default async function EditPage() {
  const viewer = await requireViewer();
  const { lang, t } = await getDict();
  const room = await getRoomForUser(viewer.user.id);
  if (!room) throw new Error('Room missing for user');
  const catalog: CatalogItem[] = OBJECTS.map((o) => ({
    type: o.type,
    name: o.name[lang],
    label: o.label[lang],
    category: o.category,
    layer: o.layer,
    premium: !!o.premium,
    hasText: !!o.hasText,
    max: o.max ?? null,
    variants: o.variants.map((v) => ({ id: v.id, name: v.name[lang], premium: !!v.premium })),
  }));
  const themes = THEMES.map((th) => ({ id: th.id, name: th.name[lang], premium: !!th.premium, swatch: th.swatch }));
  return (
    <Editor
      roomId={room.id}
      initial={{ theme: room.theme, objects: room.objects }}
      plus={viewer.plan.plus}
      username={viewer.user.username}
      domain={appDomain()}
      lang={lang}
      t={t.editor}
      tRoom={t.room}
      catalog={catalog}
      themes={themes}
    />
  );
}
