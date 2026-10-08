import { getObjectDef } from './registry';
import { DEFAULT_THEME, getTheme } from './themes';
import type { RoomData } from './types';

/**
 * What visitors see: without Room+, premium objects are hidden, premium
 * variants fall back to the first free variant and premium themes fall back
 * to the default theme. Nothing is deleted from the stored room.
 */
export function visibleRoom(room: RoomData, plus: boolean): RoomData {
  if (plus) return room;
  const theme = getTheme(room.theme).premium ? DEFAULT_THEME : room.theme;
  const objects = room.objects.flatMap((o) => {
    const def = getObjectDef(o.type);
    if (!def || def.premium) return [];
    const v = def.variants.find((x) => x.id === o.variant);
    if (v && !v.premium) return [o];
    const free = def.variants.find((x) => !x.premium);
    return free ? [{ ...o, variant: free.id }] : [];
  });
  return { theme, objects };
}

/** True when a room uses anything that needs Room+. */
export function usesPremium(room: RoomData): boolean {
  if (getTheme(room.theme).premium) return true;
  return room.objects.some((o) => {
    const def = getObjectDef(o.type);
    return !!def?.premium || !!def?.variants.find((v) => v.id === o.variant)?.premium;
  });
}
