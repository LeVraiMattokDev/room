/**
 * Palette tokens. Every sprite references tokens, never raw hex values, so
 * themes can remap the whole room by swapping a palette.
 *
 * Base palette = "Lo-fi Night": night blues, deep violets, lamp ambers,
 * and two soft neons (pink, cyan) used sparingly.
 */
export const NIGHT = {
  // Darks & blues (shadows, wall, sky)
  void: '#07060f',
  ink: '#0f0c1e',
  night1: '#161229',
  night2: '#1d1836',
  night3: '#262045',
  night4: '#322a58',
  night5: '#41376e',
  dusk1: '#544785',
  dusk2: '#6c5b9e',
  lilac: '#8f7dbf',
  haze: '#b8aad9',
  mist: '#ddd3f0',

  // Sky
  sky0: '#0b0a1c',
  sky1: '#121030',
  sky2: '#1b1742',
  sky3: '#272055',
  skyGlow: '#3d2a66',
  star: '#cfc6f2',
  moon: '#f4ead2',
  moonShade: '#cbbfa6',

  // City
  city0: '#0d0b1d',
  city1: '#151230',
  city2: '#1f1a40',
  winWarm: '#f2b25c',
  winWarmDim: '#a8673f',
  winCool: '#7fc6d8',

  // Warm light
  ember: '#4a2233',
  rust: '#7d3337',
  clay: '#ad4f3c',
  orange: '#dd7a3e',
  amber: '#f0a64b',
  gold: '#ffcc6a',
  glow: '#ffe6a3',
  cream: '#fff3d4',

  // Wood (night tinted)
  wood0: '#22162a',
  wood1: '#352236',
  wood2: '#4d2f42',
  wood3: '#6b434e',
  wood4: '#8f5e5c',

  // Fabric / paper
  fab0: '#2b2350',
  fab1: '#3c3170',
  fab2: '#52448f',
  paper: '#e8dcc0',
  paperShade: '#b9a98e',

  // Plants
  leaf0: '#10262a',
  leaf1: '#183a38',
  leaf2: '#245446',
  leaf3: '#377455',
  leaf4: '#5c9a63',

  // Metal / plastic
  steel0: '#1e1d2c',
  steel1: '#34324a',
  steel2: '#575471',
  steel3: '#8a87a6',
  steel4: '#bebbd6',

  // Screens
  screen0: '#0b1f2e',
  screen1: '#163f55',
  screen2: '#2f7f95',
  screen3: '#6fd0dc',

  // Soft neons — use sparingly
  pink: '#ff74b0',
  pinkDim: '#a8457a',
  cyan: '#62e3ea',
  cyanDim: '#2b8c99',

  // Accent
  red: '#c8424f',
  redDim: '#7e2a3d',
  terra: '#9c5d48',
  terraDim: '#6b3e37',

  // Hover outline
  outline: '#ffd88a',
} as const;

export type Token = keyof typeof NIGHT;
export type Palette = Record<Token, string>;

/** Token → hex resolver bound to a palette. */
export type P = Palette;
