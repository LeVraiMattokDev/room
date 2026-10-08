import DEMO_PHOTOS from './demo-photos.json';
import type { RoomData } from './types';

/** Demo room shown on /demo and used for previews and seeding. */
export const SAMPLE_ROOM: RoomData = {
  theme: 'lofi-night',
  objects: [
    { id: 'rug', type: 'rug', variant: 'round', x: 116, y: 158 },
    { id: 'lights', type: 'fairy-lights', variant: 'warm', x: 6, y: 9 },
    { id: 'shelf', type: 'bookshelf', variant: 'tall', x: 10, y: 76 },
    { id: 'poster', type: 'poster', variant: 'moon', x: 52, y: 30, content: { name: 'Mila', tagline: 'Sound designer & night owl', text: 'I make ambient music, take too many photos of the city at night and build small weird websites. Currently: learning modular synths.', location: 'Lausanne' } },
    { id: 'lamp', type: 'lamp', variant: 'floor', x: 92, y: 88 },
    { id: 'desk', type: 'computer', variant: 'crt', x: 116, y: 94 },
    { id: 'cat', type: 'cat', variant: 'black', x: 184, y: 80 },
    { id: 'photos', type: 'frames', variant: 'polaroids', x: 234, y: 26, content: { photos: [] } },
    { id: 'phone', type: 'phone', variant: 'rotary', x: 228, y: 64 },
    { id: 'vinyl', type: 'vinyl', variant: 'cabinet', x: 250, y: 114 },
    { id: 'plant', type: 'plant', variant: 'monstera', x: 288, y: 118 },
  ],
};

/** The public demo room: the sample layout, with content in every object. */
export const DEMO_ROOM: RoomData = {
  theme: 'lofi-night',
  objects: SAMPLE_ROOM.objects.map((o) => {
    switch (o.id) {
      case 'vinyl':
        return {
          ...o,
          content: {
            title: 'On the turntable',
            tracks: [
              { url: 'https://open.spotify.com/playlist/37i9dQZF1DWWQRwui0ExPn', title: 'Late night loops' },
              { url: 'https://soundcloud.com/lofi_girl', title: 'Rainy desk session' },
            ],
          },
        };
      case 'desk':
        return {
          ...o,
          content: {
            title: 'Things I made',
            projects: [
              { title: 'Tidepool', description: 'A generative ambient album that never plays the same way twice. Built with the Web Audio API.', url: 'https://example.com/tidepool' },
              { title: 'Night bus atlas', description: 'Photo series: the last bus lines of the city, shot over one winter.', url: 'https://example.com/night-bus' },
              { title: 'Room', description: 'This room. Every object here opens something.' },
            ],
          },
        };
      case 'shelf':
        return {
          ...o,
          content: {
            title: 'Bookmarks',
            links: [
              { title: 'My newsletter (monthly-ish)', url: 'https://example.com/newsletter' },
              { title: 'Sample pack: Rain on tin', url: 'https://example.com/samples' },
              { title: 'Gear I actually use', url: 'https://example.com/gear' },
            ],
          },
        };
      case 'photos':
        return { ...o, content: { title: 'Lately', photos: DEMO_PHOTOS } };
      case 'phone':
        return {
          ...o,
          content: {
            links: [
              { network: 'instagram', url: 'https://instagram.com/', handle: '@mila.at.night' },
              { network: 'soundcloud', url: 'https://soundcloud.com/', handle: 'mila' },
              { network: 'bluesky', url: 'https://bsky.app/', handle: '@mila.bsky.social' },
              { network: 'email', url: 'hello@example.com' },
            ],
          },
        };
      default:
        return o;
    }
  }),
};
