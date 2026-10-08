import { describe, expect, it } from 'vitest';
import { assertPremiumAllowed, canEditRoom, getRoomForUser, saveRoom, starterRoom, validateRoom } from '../src/lib/services/rooms';
import type { RoomData } from '../src/lib/room/types';
import { makeUser } from './helpers';

const actorOf = (u: { id: string }, extra: Partial<{ isAdmin: boolean; plus: boolean }> = {}) => ({ id: u.id, isAdmin: false, plus: false, ...extra });

describe('edit rights', () => {
  it('lets the owner save their room', async () => {
    const mila = await makeUser('mila');
    const room = (await getRoomForUser(mila.id))!;
    const next = { theme: 'lofi-night', objects: [{ id: 'cat', type: 'cat', variant: 'orange', x: 10, y: 120 }] };
    await saveRoom(actorOf(mila), room.id, next, false);
    expect((await getRoomForUser(mila.id))!.objects).toEqual(next.objects);
  });

  it('refuses another user', async () => {
    const mila = await makeUser('mila');
    const eve = await makeUser('eve');
    const room = (await getRoomForUser(mila.id))!;
    await expect(saveRoom(actorOf(eve), room.id, { theme: 'lofi-night', objects: [] }, false)).rejects.toMatchObject({ code: 'forbidden' });
    expect((await getRoomForUser(mila.id))!.objects.length).toBeGreaterThan(0);
  });

  it('refuses anonymous saves', async () => {
    const mila = await makeUser('mila');
    const room = (await getRoomForUser(mila.id))!;
    await expect(saveRoom(null, room.id, { theme: 'lofi-night', objects: [] }, false)).rejects.toMatchObject({ code: 'unauthorized' });
  });

  it('lets an admin fix someone else’s room', async () => {
    const mila = await makeUser('mila');
    const admin = await makeUser('boss');
    const room = (await getRoomForUser(mila.id))!;
    expect(canEditRoom(actorOf(admin, { isAdmin: true }), room)).toBe(true);
    await saveRoom(actorOf(admin, { isAdmin: true }), room.id, { theme: 'lofi-night', objects: [] }, false);
    expect((await getRoomForUser(mila.id))!.objects).toEqual([]);
  });
});

describe('room validation', () => {
  const owner = '11111111-1111-1111-1111-111111111111';

  it('accepts the starter room', () => {
    expect(() => validateRoom(starterRoom('mila'), owner)).not.toThrow();
  });

  it('rejects unknown objects, variants and themes', () => {
    expect(() => validateRoom({ theme: 'lofi-night', objects: [{ id: 'a', type: 'spaceship', variant: 'x', x: 0, y: 0 }] }, owner)).toThrow();
    expect(() => validateRoom({ theme: 'lofi-night', objects: [{ id: 'a', type: 'cat', variant: 'dragon', x: 0, y: 0 }] }, owner)).toThrow();
    expect(() => validateRoom({ theme: 'vaporwave', objects: [] }, owner)).toThrow();
  });

  it('rejects javascript: links and photos uploaded by someone else', () => {
    const bad = (content: unknown) => ({ theme: 'lofi-night', objects: [{ id: 'a', type: 'bookshelf', variant: 'tall', x: 0, y: 0, content }] });
    expect(() => validateRoom(bad({ links: [{ title: 'x', url: 'javascript:alert(1)' }] }), owner)).toThrow();
    const photo = { id: 'p', src: '/u/22222222-2222-2222-2222-222222222222/a.webp', thumb: '/u/22222222-2222-2222-2222-222222222222/a-t.webp', w: 10, h: 10 };
    expect(() =>
      validateRoom({ theme: 'lofi-night', objects: [{ id: 'f', type: 'frames', variant: 'gallery', x: 0, y: 0, content: { photos: [photo] } }] }, owner),
    ).toThrow(/foreign upload/);
  });

  it('enforces one-per-room objects', () => {
    const two = { theme: 'lofi-night', objects: [1, 2].map((i) => ({ id: `v${i}`, type: 'vinyl', variant: 'cabinet', x: 0, y: 0 })) };
    expect(() => validateRoom(two, owner)).toThrow(/too many/);
  });
});

describe('premium gating', () => {
  const base: RoomData = { theme: 'lofi-night', objects: [{ id: 'cat', type: 'cat', variant: 'black', x: 0, y: 0 }] };
  const withAquarium: RoomData = { ...base, objects: [...base.objects, { id: 'aq', type: 'aquarium', variant: 'tropical', x: 0, y: 0 }] };

  it('blocks adding premium items without Room+', () => {
    expect(() => assertPremiumAllowed(base, withAquarium, false)).toThrow();
    expect(() => assertPremiumAllowed(base, { ...base, theme: 'snow-night' }, false)).toThrow();
  });

  it('allows them with Room+', () => {
    expect(() => assertPremiumAllowed(base, withAquarium, true)).not.toThrow();
  });

  it('lets a former subscriber keep (but not add) premium items', () => {
    expect(() => assertPremiumAllowed(withAquarium, withAquarium, false)).not.toThrow();
    const moved = { ...withAquarium, objects: withAquarium.objects.map((o) => ({ ...o, x: o.x + 4 })) };
    expect(() => assertPremiumAllowed(withAquarium, moved, false)).not.toThrow();
  });
});
