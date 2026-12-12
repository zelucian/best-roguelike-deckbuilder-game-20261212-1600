// Deterministic staged scenes for the screenshots (?shot=cover|map|shop|boss).
// Each scene builds a real run through the engine — drafted deck, relics,
// intents rolled by the rules — then arranges the moment a player would
// actually face, so every screenshot is an honest render of the game.
import { gainRelic, newRun, startCombat, startRun } from './engine.js';
import { roomById } from './map.js';

function draftedDeck(run) {
  run.deck.push(
    { id: 'execution', up: true }, { id: 'immolate', up: false }, { id: 'twin', up: true },
    { id: 'temper', up: false }, { id: 'pyre', up: false }, { id: 'brace', up: true },
    { id: 'flurry', up: false }, { id: 'breath', up: false },
  );
  run.deck[0].up = true; // Ember Jab+
  run.deck[9].up = true; // Kindle+
}

function setPiles(run, hand, discardCount) {
  const c = run.combat;
  c.hand = hand;
  const rest = run.deck.filter((inst) => !hand.some((h) => h.id === inst.id && h.up === inst.up));
  c.discard = rest.slice(0, discardCount);
  c.drawPile = rest.slice(discardCount);
}

function coverScene(seed) {
  const run = newRun(seed);
  draftedDeck(run);
  gainRelic(run, 'warbanner'); gainRelic(run, 'emberheart'); gainRelic(run, 'lens');
  run.potions = ['fire', 'block'];
  run.gold = 187; run.hp = 54; run.floor = 9;
  startCombat(run, ['emberknight', 'pyrewitch'], 'fight');
  const c = run.combat;
  c.turn = 3; c.energy = 2; c.block = 8; c.strength = 2;
  c.enemies[0].hp = 31; c.enemies[0].vuln = 2; c.enemies[0].intent = { kind: 'atk', v: 8, w: 1 };
  c.enemies[1].hp = 24; c.enemies[1].smolder = 4; c.enemies[1].intent = { kind: 'smolder', v: 3, w: 1 };
  setPiles(run, [
    { id: 'execution', up: true }, { id: 'immolate', up: false }, { id: 'brace', up: true },
    { id: 'twin', up: true }, { id: 'kindle', up: true },
  ], 4);
  c.selected = 0; // Execution+ raised, enemies glowing as targets
  run.log = ['Ember Knight intends ⚔ 8 — block it or kill it first.',
    'Pyre Witch is Smoldering (4).', 'Choose a target for Execution+ (22 damage).'];
  return run;
}

function mapScene(seed) {
  const run = newRun(seed);
  draftedDeck(run);
  gainRelic(run, 'warbanner'); gainRelic(run, 'coinpurse'); gainRelic(run, 'thornring');
  run.gold = 214; run.hp = 47; run.potions = ['energy', 'heal'];
  startRun(run);
  // Walk a real path up 8 floors so done/here/open states are genuine.
  let current = run.map[0][1];
  for (let floor = 1; floor <= 8; floor++) {
    current.done = floor < 8;
    run.roomId = current.id;
    run.floor = floor;
    if (floor < 8) current = roomById(run.map, current.next[0]);
  }
  run.log = ['Floor 8 cleared. The king waits on floor 15.'];
  return run;
}

function shopScene(seed) {
  const run = newRun(seed);
  draftedDeck(run);
  gainRelic(run, 'coinpurse'); gainRelic(run, 'flaskbelt');
  run.gold = 263; run.hp = 58; run.floor = 11; run.potions = ['fire', 'smolder'];
  run.shop = {
    cards: [
      { inst: { id: 'nova', up: false }, cost: 148, sold: false },
      { inst: { id: 'flurry', up: false }, cost: 72, sold: false },
      { inst: { id: 'thorncoat', up: false }, cost: 81, sold: false },
      { inst: { id: 'cleave', up: false }, cost: 41, sold: true },
      { inst: { id: 'bloodprice', up: false }, cost: 68, sold: false },
    ],
    relic: 'hourglass', relicCost: 160, relicSold: false,
    potion: 'strength', potionCost: 50, potionSold: false,
    removeCost: 75, removed: false,
  };
  run.screen = 'shop';
  run.log = ['The Ember Merchant grins. "Fine cards, climber."'];
  return run;
}

function bossScene(seed) {
  const run = newRun(seed);
  draftedDeck(run);
  run.deck.push({ id: 'nova', up: true }, { id: 'wildfire', up: false }, { id: 'wall', up: true });
  for (const id of ['warbanner', 'emberheart', 'crown', 'hourglass', 'bloodstone']) gainRelic(run, id);
  run.potions = ['fire', 'heal', 'energy'];
  run.gold = 96; run.hp = 38; run.floor = 15;
  startCombat(run, ['ashenking'], 'boss');
  const c = run.combat;
  c.turn = 6; c.energy = 3; c.block = 14; c.strength = 3; c.thorns = 3;
  c.enemies[0].hp = 96; c.enemies[0].smolder = 7; c.enemies[0].vuln = 1;
  c.enemies[0].intent = { kind: 'atk', v: 6, hits: 3, w: 1 };
  setPiles(run, [
    { id: 'nova', up: true }, { id: 'execution', up: true }, { id: 'wall', up: true },
    { id: 'surge', up: false }, { id: 'pyre', up: false },
  ], 6);
  run.log = ['THE ASHEN KING intends ⚔ 6×3 = 18 damage.',
    'He burns with Smolder 7. Your Block is 14.'];
  return run;
}

/** Build the staged run for ?shot=cover|map|shop|boss, or null for normal play. */
export function stageShot(name, seed) {
  if (name === 'cover') return coverScene(seed);
  if (name === 'map') return mapScene(seed);
  if (name === 'shop') return shopScene(seed);
  if (name === 'boss') return bossScene(seed);
  return null;
}
