import type { ObjectDef } from './types';
import { computer } from './objects/computer';
import { aquariumDef, arcadeDef, bookshelf } from './objects/furniture';
import { cat, fairy, hangingPlantDef, lamp, plant, rugDef } from './objects/decor';
import { guitarDef, vinyl } from './objects/music';
import { frames, neon, phone, poster } from './objects/wall';

/**
 * Every object type available in the editor. To add a new object, create its
 * definition (sprite + variants + category) and list it here.
 */
export const OBJECTS: ObjectDef[] = [
  vinyl,
  frames,
  computer,
  bookshelf,
  poster,
  phone,
  cat,
  plant,
  hangingPlantDef,
  lamp,
  fairy,
  rugDef,
  guitarDef,
  arcadeDef,
  neon,
  aquariumDef,
];

const byType = new Map(OBJECTS.map((o) => [o.type, o]));

export function getObjectDef(type: string): ObjectDef | undefined {
  return byType.get(type);
}
