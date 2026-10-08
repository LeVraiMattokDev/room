import { NIGHT, type Palette } from '../pixel/palette';
import type { ThemeDef } from './types';

const night: ThemeDef = {
  id: 'lofi-night',
  name: { en: 'Lo-fi Night', fr: 'Nuit lo-fi' },
  palette: NIGHT,
  weather: 'rain',
  wall: 'stripes',
  swatch: [NIGHT.night3, NIGHT.amber, NIGHT.pink],
};

const SNOW: Palette = {
  ...NIGHT,
  sky0: '#0a0f1f',
  sky1: '#101a33',
  sky2: '#182746',
  sky3: '#22365a',
  skyGlow: '#33476e',
  night1: '#121a2c',
  night2: '#18223a',
  night3: '#202d4a',
  night4: '#2b3b5e',
  night5: '#3a4d75',
  dusk1: '#4d6290',
  city0: '#0b1122',
  city1: '#141d36',
  fab0: '#3a1f2e',
  fab1: '#5a2d3d',
  fab2: '#7a3f4c',
};

const snow: ThemeDef = {
  id: 'snow-night',
  name: { en: 'First Snow', fr: 'Première neige' },
  premium: true,
  palette: SNOW,
  weather: 'snow',
  wall: 'stripes',
  swatch: [SNOW.night3, SNOW.mist, SNOW.fab2],
};

const DUSK: Palette = {
  ...NIGHT,
  sky0: '#1f1840',
  sky1: '#3a2557',
  sky2: '#6b3563',
  sky3: '#a8495f',
  skyGlow: '#e0805a',
  star: '#ffd9c2',
  moon: '#fff1d6',
  city0: '#24142e',
  city1: '#3a1f3e',
  night1: '#1e1530',
  night2: '#2a1d3f',
  night3: '#36264f',
  night4: '#463262',
  night5: '#5a4178',
  winWarm: '#ffcf7a',
};

const dusk: ThemeDef = {
  id: 'golden-hour',
  name: { en: 'Last Light', fr: 'Dernière lueur' },
  premium: true,
  palette: DUSK,
  weather: 'clear',
  wall: 'plain',
  swatch: [DUSK.sky2, DUSK.skyGlow, DUSK.night4],
};

const NEON: Palette = {
  ...NIGHT,
  night1: '#140f22',
  night2: '#1b1430',
  night3: '#231a3d',
  night4: '#30234f',
  night5: '#3f2e66',
  skyGlow: '#4a2560',
  winWarm: '#ff8fc3',
  winCool: '#7ff0f5',
  fab0: '#1d2b44',
  fab1: '#25395a',
  fab2: '#2f4a73',
};

const neon: ThemeDef = {
  id: 'neon-alley',
  name: { en: 'Neon Alley', fr: 'Ruelle néon' },
  premium: true,
  palette: NEON,
  weather: 'rain',
  wall: 'brick',
  swatch: [NEON.night3, NEON.pink, NEON.cyan],
};

export const THEMES: ThemeDef[] = [night, snow, dusk, neon];
export const DEFAULT_THEME = night.id;

export function getTheme(id: string | undefined): ThemeDef {
  return THEMES.find((t) => t.id === id) ?? night;
}
