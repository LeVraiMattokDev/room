import type { PixelCanvas } from '../pixel/canvas';
import type { Palette, Token } from '../pixel/palette';

export const ROOM_W = 320;
export const ROOM_H = 180;
/** Floor line: wall above, floor below. */
export const FLOOR_Y = 138;
/** Editor snapping grid, in art pixels. */
export const GRID = 2;

export type Lang = 'en' | 'fr';
export type I18nText = { en: string; fr: string };

/** Which parallax plane an object lives on. */
export type Layer = 'wall' | 'floor' | 'front';

export type Category = 'music' | 'photos' | 'projects' | 'links' | 'about' | 'social' | 'decor';

/** An object placed in a room, as stored in the database. */
export interface PlacedObject {
  id: string;
  type: string;
  variant: string;
  x: number;
  y: number;
  flip?: boolean;
  /** Optional custom hover label. */
  label?: string;
  /** Type-specific content, validated by the type's schema. */
  content?: unknown;
}

export interface RoomData {
  theme: string;
  objects: PlacedObject[];
}

export interface Light {
  /** Position relative to the object's top-left. */
  x: number;
  y: number;
  r: number;
  color: Token;
  strength: number;
  flicker?: boolean;
}

export type Anim =
  /** Frame-by-frame animation. Frame 0 is what static renders (OG image) show. */
  | { kind: 'frames'; frames: PixelCanvas[]; duration: number; delay?: number; sequence?: number[] }
  /** Opacity breathing between min and max. */
  | { kind: 'breathe'; canvas: PixelCanvas; duration: number; min: number; max: number; delay?: number }
  /** Rising + fading (steam, smoke). */
  | { kind: 'rise'; canvas: PixelCanvas; duration: number; dy: number; delay?: number }
  /** Continuous vertical loop of a tile (rain, snow). `h` is the tile height. */
  | { kind: 'fall'; canvas: PixelCanvas; duration: number; h: number; opacity?: number };

export interface ObjectArt {
  w: number;
  h: number;
  base: PixelCanvas;
  /** Drawn above base. */
  anims?: Anim[];
  lights?: Light[];
}

export interface DrawContext {
  p: Palette;
  variant: string;
  content: unknown;
  seed: number;
}

export interface VariantDef {
  id: string;
  name: I18nText;
  premium?: boolean;
}

export interface ObjectDef {
  type: string;
  name: I18nText;
  /** Default hover label. */
  label: I18nText;
  category: Category;
  layer: Layer;
  premium?: boolean;
  /** Drawn flat on the floor, behind every other floor object (rugs). */
  ground?: boolean;
  /** The art depends on the content (photos in frames, name on poster…). */
  artUsesContent?: boolean;
  /** Decorative object with a short custom text (neon sign). */
  hasText?: boolean;
  variants: VariantDef[];
  /** Max instances per room (undefined = unlimited). */
  max?: number;
  draw(ctx: DrawContext): ObjectArt;
}

export type Weather = 'rain' | 'snow' | 'clear';

export interface ThemeDef {
  id: string;
  name: I18nText;
  premium?: boolean;
  palette: Palette;
  weather: Weather;
  /** Wall treatment. */
  wall: 'stripes' | 'plain' | 'brick';
  /** Swatch colours for the theme picker. */
  swatch: [string, string, string];
}
