// 12 original enemies: 8 regulars, 3 elites, 1 boss. Each has a move list;
// the engine rolls the next move and shows it as an intent BEFORE it lands,
// so every turn is a planning problem: block the hit, kill first, or race.
// Move kinds: atk (dmg x hits), block, buff (strength), debuff (weak/vuln on
// the player), smolder (on the player), heal. `w` is the roll weight,
// `minFloor` gates when a move joins the list, `once` moves fire one time.

export const ENEMIES = {
  // ---- regulars ----
  sootimp:   { name: 'Soot Imp',      icon: '👺', hue: 18,  hp: [22, 28], moves: [
    { kind: 'atk', v: 6, w: 3 }, { kind: 'atk', v: 3, hits: 2, w: 2 }, { kind: 'debuff', weak: 1, w: 1 } ] },
  ashfox:    { name: 'Ash Fox',       icon: '🦊', hue: 28,  hp: [26, 32], moves: [
    { kind: 'atk', v: 8, w: 3 }, { kind: 'block', v: 6, w: 2 }, { kind: 'buff', v: 2, w: 1 } ] },
  cinderbat: { name: 'Cinder Bat',    icon: '🦇', hue: 270, hp: [18, 24], moves: [
    { kind: 'atk', v: 4, hits: 2, w: 3 }, { kind: 'atk', v: 9, w: 2 } ] },
  slaghound: { name: 'Slag Hound',    icon: '🐺', hue: 210, hp: [32, 40], moves: [
    { kind: 'atk', v: 10, w: 3 }, { kind: 'debuff', vuln: 1, w: 1 }, { kind: 'atk', v: 5, hits: 2, w: 2 } ] },
  pyrewitch: { name: 'Pyre Witch',    icon: '🧙', hue: 320, hp: [30, 38], moves: [
    { kind: 'smolder', v: 3, w: 2 }, { kind: 'atk', v: 7, w: 3 }, { kind: 'debuff', weak: 2, w: 1 } ] },
  kilngolem: { name: 'Kiln Golem',    icon: '🗿', hue: 40,  hp: [38, 46], moves: [
    { kind: 'atk', v: 11, w: 2 }, { kind: 'block', v: 12, w: 2 }, { kind: 'buff', v: 3, w: 1 } ] },
  emberknight:{ name: 'Ember Knight', icon: '♞',  hue: 0,   hp: [34, 42], moves: [
    { kind: 'atk', v: 8, w: 3 }, { kind: 'atk', v: 5, hits: 2, w: 2 }, { kind: 'block', v: 9, w: 1 } ] },
  smokeoracle:{ name: 'Smoke Oracle', icon: '🔮', hue: 190, hp: [34, 42], moves: [
    { kind: 'debuff', vuln: 2, w: 2 }, { kind: 'atk', v: 11, w: 2 }, { kind: 'heal', v: 8, w: 1 } ] },

  // ---- elites ----
  forgefiend:{ name: 'Forge Fiend',   icon: '👹', hue: 8,   hp: [66, 76], elite: true, moves: [
    { kind: 'atk', v: 13, w: 3 }, { kind: 'atk', v: 5, hits: 3, w: 2 }, { kind: 'buff', v: 3, w: 1 }, { kind: 'block', v: 14, w: 1 } ] },
  widowsaint:{ name: 'Widow Saint',   icon: '🕷', hue: 285, hp: [60, 70], elite: true, moves: [
    { kind: 'smolder', v: 5, w: 2 }, { kind: 'atk', v: 11, w: 3 }, { kind: 'debuff', weak: 2, vuln: 1, w: 1 } ] },
  twinwardens:{ name: 'Twin Warden',  icon: '🛡', hue: 150, hp: [56, 66], elite: true, moves: [
    { kind: 'block', v: 16, w: 2 }, { kind: 'atk', v: 15, w: 2 }, { kind: 'buff', v: 4, w: 1 } ] },

  // ---- boss: the run ends here, one way or the other ----
  ashenking: { name: 'THE ASHEN KING', icon: '👑', hue: 45, hp: [132, 132], boss: true, moves: [
    { kind: 'atk', v: 15, w: 3 }, { kind: 'atk', v: 6, hits: 3, w: 2 },
    { kind: 'buff', v: 3, w: 1 }, { kind: 'debuff', weak: 2, vuln: 2, w: 1 },
    { kind: 'block', v: 20, w: 1 }, { kind: 'smolder', v: 6, w: 1 } ] },
};

export const REGULARS = Object.keys(ENEMIES).filter((id) => !ENEMIES[id].elite && !ENEMIES[id].boss);
export const ELITES = Object.keys(ENEMIES).filter((id) => ENEMIES[id].elite);

/** Which enemies wait in a room: solo early, pairs and trios as floors climb. */
export function encounterFor(rng, floor, kind) {
  if (kind === 'boss') return ['ashenking'];
  if (kind === 'elite') return [rng.pick(ELITES)];
  const roll = rng.next();
  const count = floor <= 2 ? 1 : floor <= 6 ? (roll < 0.55 ? 1 : 2) : (roll < 0.25 ? 1 : roll < 0.8 ? 2 : 3);
  const pool = REGULARS.filter((id) => floor >= 4 || !['kilngolem', 'emberknight', 'smokeoracle'].includes(id));
  return Array.from({ length: count }, () => rng.pick(pool));
}
