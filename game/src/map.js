// The branching room map: 15 floors, 3-4 rooms per floor, paths that fork and
// rejoin, ending in the boss on floor 15 — the room that ends the run.
// Room kinds: fight, elite, rest, shop, event, treasure, boss.

export const FLOORS = 15;
export const ROOM_ICON = { fight: '⚔', elite: '💀', rest: '🔥', shop: '🪙', event: '❓', treasure: '🎁', boss: '👑' };
export const ROOM_NAME = { fight: 'Fight', elite: 'Elite', rest: 'Rest', shop: 'Shop', event: 'Event', treasure: 'Treasure', boss: 'BOSS' };

function kindFor(rng, floor) {
  if (floor === 1) return 'fight';
  if (floor === FLOORS - 1) return 'rest'; // a campfire before the king
  const roll = rng.next();
  if (floor >= 5 && roll < 0.14) return 'elite';
  if (roll < 0.24) return 'event';
  if (roll < 0.36) return 'rest';
  if (roll < 0.46) return 'shop';
  if (roll < 0.52) return 'treasure';
  return 'fight';
}

/**
 * Generate the map. Returns rows[floor] = [{id, floor, col, kind, next:[ids]}].
 * Every room links to 1-2 rooms on the next floor; floor 15 is the boss alone.
 */
export function generateMap(rng) {
  const rows = [];
  let id = 0;
  for (let floor = 1; floor < FLOORS; floor++) {
    const width = floor === 1 ? 3 : rng.int(3, 4);
    const row = [];
    for (let col = 0; col < width; col++) {
      row.push({ id: id++, floor, col, kind: kindFor(rng, floor), next: [], done: false });
    }
    rows.push(row);
  }
  rows.push([{ id: id++, floor: FLOORS, col: 1, kind: 'boss', next: [], done: false }]);

  for (let f = 0; f < rows.length - 1; f++) {
    const row = rows[f];
    const nextRow = rows[f + 1];
    for (const room of row) {
      // Link to the nearest room above, sometimes also its neighbour: forks.
      const ratio = nextRow.length === 1 ? 0 : (room.col / Math.max(1, row.length - 1)) * (nextRow.length - 1);
      const near = Math.round(ratio);
      const targets = new Set([nextRow[near].id]);
      if (nextRow.length > 1 && rng.chance(0.45)) {
        const side = near + (rng.chance(0.5) ? 1 : -1);
        if (side >= 0 && side < nextRow.length) targets.add(nextRow[side].id);
      }
      room.next = [...targets];
    }
    // No orphan rooms: every room above must be reachable from below.
    for (const above of nextRow) {
      if (!row.some((r) => r.next.includes(above.id))) {
        const below = row[Math.min(row.length - 1, Math.round((above.col / Math.max(1, nextRow.length - 1)) * (row.length - 1)))];
        below.next.push(above.id);
      }
    }
  }
  return rows;
}

export function roomById(rows, id) {
  for (const row of rows) for (const room of row) if (room.id === id) return room;
  return null;
}

/** Rooms the player may enter now: floor 1 at the start, else `next` of current. */
export function reachableRooms(rows, currentId) {
  if (currentId === null) return rows[0];
  const current = roomById(rows, currentId);
  return current.next.map((id) => roomById(rows, id));
}
