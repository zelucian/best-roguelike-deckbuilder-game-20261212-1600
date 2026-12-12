// The pure game engine: run state, combat, rewards, shop, rest and events.
// No DOM in here — render.js draws what this returns and main.js feeds input
// back in, so the whole game can be simulated headlessly in Node.
// Statuses: Vulnerable (+50% damage taken), Weak (-25% damage dealt),
// Smolder (burns for its stacks at turn start, then -1), Strength (+damage),
// Dexterity (+Block), Thorns (reflects attack damage).

import { CARDS, DRAFTABLE, POTIONS, RELICS, STARTER_DECK, cardDef } from './cards.js';
import { ENEMIES, encounterFor } from './enemies.js';
import { FLOORS, generateMap, reachableRooms, roomById } from './map.js';
import { makeRng } from './random.js';

export const BASE_ENERGY = 3;
export const HAND_SIZE = 5;
export const MAX_HP = 80;

export function newRun(seed) {
  const rng = makeRng(seed);
  return {
    seed, rng,
    screen: 'title', // title | map | combat | reward | shop | rest | event | treasure | over | win
    hp: MAX_HP, maxHp: MAX_HP, gold: 99,
    deck: STARTER_DECK.map((id) => ({ id, up: false })),
    relics: [], potions: ['fire'],
    map: generateMap(rng), roomId: null, floor: 0,
    combat: null, reward: null, shop: null, event: null,
    stats: { turns: 0, cardsPlayed: 0, damageDealt: 0, damageTaken: 0, goldEarned: 0, kills: 0, rooms: 0 },
    log: [],
  };
}

export function say(run, text) {
  run.log.push(text);
  if (run.log.length > 6) run.log.shift();
}

export function potionSlots(run) { return run.relics.includes('flaskbelt') ? 4 : 3; }
export function hasRelic(run, id) { return run.relics.includes(id); }

function gainGold(run, amount) {
  const total = Math.round(amount * (hasRelic(run, 'coinpurse') ? 1.25 : 1));
  run.gold += total;
  run.stats.goldEarned += total;
  return total;
}

function heal(run, amount) {
  const before = run.hp;
  run.hp = Math.min(run.maxHp, run.hp + amount);
  return run.hp - before;
}

export function gainRelic(run, id) {
  if (run.relics.includes(id)) { gainGold(run, 40); return; }
  run.relics.push(id);
  if (id === 'crown') { run.maxHp += 10; heal(run, 10); }
  say(run, `Relic gained: ${RELICS[id].name}.`);
}

function randomRelic(run) {
  const pool = Object.keys(RELICS).filter((id) => !run.relics.includes(id));
  return pool.length ? run.rng.pick(pool) : null;
}

function randomPotion(run) { return run.rng.pick(Object.keys(POTIONS)); }

function draftChoices(run, count, rareBoost = 0) {
  const out = [];
  const used = new Set();
  while (out.length < count) {
    const roll = run.rng.next();
    const rarity = roll < 0.06 + rareBoost ? 'rare' : roll < 0.42 ? 'uncommon' : 'common';
    const pool = DRAFTABLE.filter((id) => CARDS[id].rarity === rarity && !used.has(id));
    if (!pool.length) continue;
    const id = run.rng.pick(pool);
    used.add(id);
    out.push({ id, up: false });
  }
  return out;
}

// ---------------------------------------------------------------- map / rooms

export function startRun(run) {
  run.screen = 'map';
  say(run, 'Climb 15 floors. The Ashen King waits at the top.');
}

export function enterRoom(run, roomId) {
  const room = roomById(run.map, roomId);
  if (!room || !reachableRooms(run.map, run.roomId).some((r) => r.id === roomId)) return false;
  run.roomId = roomId;
  run.floor = room.floor;
  run.stats.rooms += 1;
  if (room.kind === 'fight' || room.kind === 'elite' || room.kind === 'boss') {
    startCombat(run, encounterFor(run.rng, room.floor, room.kind), room.kind);
  } else if (room.kind === 'shop') {
    run.shop = makeShop(run);
    run.screen = 'shop';
  } else if (room.kind === 'rest') {
    run.screen = 'rest';
  } else if (room.kind === 'treasure') {
    run.screen = 'treasure';
    const gold = gainGold(run, run.rng.int(25, 45));
    const relic = randomRelic(run);
    if (relic) gainRelic(run, relic);
    say(run, `Treasure! +${gold} gold${relic ? ` and ${RELICS[relic].name}` : ''}.`);
  } else {
    run.event = makeEvent(run);
    run.screen = 'event';
  }
  return true;
}

export function leaveRoom(run) {
  const room = roomById(run.map, run.roomId);
  if (room) room.done = true;
  run.combat = null; run.reward = null; run.shop = null; run.event = null;
  run.screen = run.hp <= 0 ? 'over' : 'map';
}

// ---------------------------------------------------------------- combat

function rollIntent(run, enemy) {
  const def = ENEMIES[enemy.id];
  const total = def.moves.reduce((sum, m) => sum + m.w, 0);
  let roll = run.rng.next() * total;
  for (const move of def.moves) {
    roll -= move.w;
    if (roll <= 0) return { ...move };
  }
  return { ...def.moves[0] };
}

/** Human-readable intent, exactly what the badge over the enemy shows. */
export function intentText(enemy) {
  const m = enemy.intent;
  if (!m) return '';
  switch (m.kind) {
    case 'atk': return `⚔ ${m.v + enemy.strength}${m.hits ? `×${m.hits}` : ''}`;
    case 'block': return `🛡 ${m.v}`;
    case 'buff': return `💪 +${m.v} Str`;
    case 'debuff': return `☠ ${[m.weak ? `Weak ${m.weak}` : '', m.vuln ? `Vuln ${m.vuln}` : ''].filter(Boolean).join(' ')}`;
    case 'smolder': return `♨ Smolder ${m.v}`;
    case 'heal': return `✚ Heal ${m.v}`;
    default: return '?';
  }
}

export function startCombat(run, enemyIds, kind) {
  const enemies = enemyIds.map((id) => {
    const def = ENEMIES[id];
    const hp = run.rng.int(def.hp[0], def.hp[1]) + (kind === 'fight' ? Math.floor(run.floor / 4) * 2 : 0);
    const enemy = { id, hp, maxHp: hp, block: 0, vuln: 0, weak: hasRelic(run, 'ashcloak') ? 1 : 0,
      smolder: 0, strength: 0, intent: null, flash: 0 };
    enemy.intent = rollIntent(run, enemy);
    return enemy;
  });
  run.combat = {
    kind, enemies, turn: 1, energy: BASE_ENERGY, maxEnergy: BASE_ENERGY,
    drawPile: run.rng.shuffle(run.deck.map((c) => ({ ...c }))),
    hand: [], discard: [], exhaust: [], powers: [],
    block: hasRelic(run, 'ironboots') ? 8 : 0,
    strength: hasRelic(run, 'warbanner') ? 1 : 0,
    dexterity: 0, thorns: hasRelic(run, 'thornring') ? 2 : 0,
    vuln: 0, weak: 0, smolder: 0, energyPerTurn: 0, smolderPerTurn: 0,
    selected: -1, over: false,
  };
  if (hasRelic(run, 'hourglass')) run.combat.energy += 1;
  drawCards(run, HAND_SIZE + (hasRelic(run, 'lens') ? 1 : 0));
  run.screen = 'combat';
  say(run, kind === 'boss' ? 'THE ASHEN KING rises from his throne.' : `${enemies.map((e) => ENEMIES[e.id].name).join(' + ')} blocks the way!`);
}

export function drawCards(run, count) {
  const c = run.combat;
  for (let i = 0; i < count; i++) {
    if (c.hand.length >= 10) return;
    if (!c.drawPile.length) {
      if (!c.discard.length) return;
      c.drawPile = run.rng.shuffle(c.discard);
      c.discard = [];
    }
    c.hand.push(c.drawPile.pop());
  }
}

function damageEnemy(run, enemy, raw) {
  const c = run.combat;
  let amount = raw;
  if (enemy.vuln > 0) amount = Math.floor(amount * 1.5);
  const blocked = Math.min(enemy.block, amount);
  enemy.block -= blocked;
  amount -= blocked;
  enemy.hp -= amount;
  enemy.flash = 1;
  run.stats.damageDealt += amount;
  if (enemy.hp <= 0 && !enemy.dead) {
    enemy.dead = true;
    run.stats.kills += 1;
    say(run, `${ENEMIES[enemy.id].name} crumbles to ash.`);
    if (hasRelic(run, 'bloodstone')) heal(run, 2);
  }
  return amount;
}

function damagePlayer(run, raw, source) {
  const c = run.combat;
  let amount = raw;
  if (c && c.vuln > 0) amount = Math.floor(amount * 1.5);
  if (c) {
    const blocked = Math.min(c.block, amount);
    c.block -= blocked;
    amount -= blocked;
  }
  run.hp -= amount;
  run.stats.damageTaken += amount;
  if (source && c && c.thorns > 0 && !source.dead) damageEnemy(run, source, c.thorns);
  if (run.hp <= 0) { run.hp = 0; run.screen = 'over'; }
  return amount;
}

function applyFx(run, fx, target) {
  const c = run.combat;
  const targets = target === 'all' ? c.enemies.filter((e) => !e.dead) : target ? [target] : [];
  for (const e of fx) {
    switch (e.k) {
      case 'dmg': {
        let base = e.v + c.strength;
        if (c.weak > 0) base = Math.floor(base * 0.75);
        for (const t of targets) for (let h = 0; h < (e.hits || 1); h++) if (!t.dead) damageEnemy(run, t, base);
        break;
      }
      case 'block': c.block += e.v + c.dexterity; break;
      case 'draw': drawCards(run, e.v); break;
      case 'energy': c.energy += e.v; break;
      case 'vuln': for (const t of targets) t.vuln += e.v; break;
      case 'weak': for (const t of targets) t.weak += e.v; break;
      case 'smolder': for (const t of targets) t.smolder += e.v; break;
      case 'strength': c.strength += e.v; break;
      case 'dexterity': c.dexterity += e.v; break;
      case 'thorns': c.thorns += e.v; break;
      case 'heal': heal(run, e.v); break;
      case 'selfdmg': run.hp -= e.v; run.stats.damageTaken += e.v; if (run.hp <= 0) { run.hp = 0; run.screen = 'over'; } break;
      case 'energyPerTurn': c.energyPerTurn += e.v; break;
      case 'smolderPerTurn': c.smolderPerTurn += e.v; break;
    }
  }
}

/** Play hand[index]; targetIndex is required for single-enemy cards. */
export function playCard(run, index, targetIndex = -1) {
  const c = run.combat;
  if (!c || c.over || run.screen !== 'combat') return false;
  const inst = c.hand[index];
  if (!inst) return false;
  const def = cardDef(inst);
  if (def.cost > c.energy) return false;
  let target = null;
  if (def.target === 'enemy') {
    target = c.enemies[targetIndex];
    if (!target || target.dead) return false;
  } else if (def.target === 'all') target = 'all';
  c.energy -= def.cost;
  c.hand.splice(index, 1);
  c.selected = -1;
  run.stats.cardsPlayed += 1;
  applyFx(run, def.fx, target);
  if (def.type === 'Power') c.powers.push(inst);
  else if (def.exhaust) c.exhaust.push(inst);
  else c.discard.push(inst);
  checkCombatEnd(run);
  return true;
}

export function usePotion(run, index, targetIndex = -1) {
  const c = run.combat;
  const id = run.potions[index];
  if (!c || !id || run.screen !== 'combat') return false;
  const def = POTIONS[id];
  if (def.target === 'enemy') {
    const target = c.enemies[targetIndex];
    if (!target || target.dead) return false;
    if (id === 'fire') damageEnemy(run, target, 20);
  } else if (id === 'block') c.block += 12;
  else if (id === 'energy') c.energy += 2;
  else if (id === 'heal') heal(run, 15);
  else if (id === 'strength') c.strength += 2;
  else if (id === 'smolder') for (const e of c.enemies) if (!e.dead) e.smolder += 8;
  run.potions.splice(index, 1);
  say(run, `Used ${def.name}.`);
  checkCombatEnd(run);
  return true;
}

function tickSmolder(run, holder, isPlayer) {
  if (holder.smolder <= 0) return;
  const amount = holder.smolder;
  holder.smolder -= 1;
  if (isPlayer) damagePlayer(run, amount, null);
  else damageEnemy(run, holder, amount);
}

export function endTurn(run) {
  const c = run.combat;
  if (!c || c.over || run.screen !== 'combat') return false;
  c.discard.push(...c.hand);
  c.hand = [];
  c.selected = -1;
  run.stats.turns += 1;

  // Enemies act on the intents they showed all turn.
  for (const enemy of c.enemies) {
    if (enemy.dead || run.screen !== 'combat') continue;
    const m = enemy.intent;
    if (m.kind === 'atk') {
      let base = m.v + enemy.strength;
      if (enemy.weak > 0) base = Math.floor(base * 0.75);
      for (let h = 0; h < (m.hits || 1); h++) damagePlayer(run, base, enemy);
    } else if (m.kind === 'block') enemy.block += m.v;
    else if (m.kind === 'buff') enemy.strength += m.v;
    else if (m.kind === 'debuff') { c.weak += m.weak || 0; c.vuln += m.vuln || 0; }
    else if (m.kind === 'smolder') c.smolder += m.v;
    else if (m.kind === 'heal') enemy.hp = Math.min(enemy.maxHp, enemy.hp + m.v);
    if (enemy.vuln > 0) enemy.vuln -= 1;
    if (enemy.weak > 0) enemy.weak -= 1;
    enemy.intent = rollIntent(run, enemy);
  }
  if (run.screen !== 'combat') return true; // died mid-turn
  if (checkCombatEnd(run)) return true;

  // New player turn: statuses tick, block expires, energy refills, draw 5.
  c.turn += 1;
  tickSmolder(run, c, true);
  for (const enemy of c.enemies) if (!enemy.dead) tickSmolder(run, enemy, false);
  if (c.vuln > 0) c.vuln -= 1;
  if (c.weak > 0) c.weak -= 1;
  c.block = 0;
  c.energy = c.maxEnergy + c.energyPerTurn;
  if (c.smolderPerTurn > 0) for (const e of c.enemies) if (!e.dead) e.smolder += c.smolderPerTurn;
  drawCards(run, HAND_SIZE);
  checkCombatEnd(run);
  return true;
}

function checkCombatEnd(run) {
  const c = run.combat;
  if (!c || c.over) return false;
  if (!c.enemies.every((e) => e.dead)) return false;
  c.over = true;
  if (c.kind === 'boss') {
    run.screen = 'win';
    say(run, 'The Ashen King falls. The spire is yours.');
    return true;
  }
  const gold = gainGold(run, c.kind === 'elite' ? run.rng.int(35, 55) : run.rng.int(12, 24));
  if (hasRelic(run, 'emberheart')) heal(run, 6);
  run.reward = {
    gold,
    cards: draftChoices(run, 3, c.kind === 'elite' ? 0.1 : 0),
    relic: c.kind === 'elite' ? randomRelic(run) : null,
    potion: run.rng.chance(0.4) && run.potions.length < potionSlots(run) ? randomPotion(run) : null,
  };
  if (run.reward.relic) gainRelic(run, run.reward.relic);
  if (run.reward.potion) run.potions.push(run.reward.potion);
  run.screen = 'reward';
  return true;
}

export function takeRewardCard(run, index) {
  if (!run.reward) return false;
  if (index >= 0 && run.reward.cards[index]) {
    run.deck.push(run.reward.cards[index]);
    say(run, `Added ${CARDS[run.reward.cards[index].id].name} to your deck (${run.deck.length} cards).`);
  }
  leaveRoom(run);
  return true;
}

// ---------------------------------------------------------------- shop / rest / events

function makeShop(run) {
  const price = { common: 45, uncommon: 75, rare: 150 };
  return {
    cards: draftChoices(run, 5, 0.08).map((inst) => ({ inst, cost: price[CARDS[inst.id].rarity] + run.rng.int(-8, 12), sold: false })),
    relic: randomRelic(run), relicCost: 160, relicSold: false,
    potion: randomPotion(run), potionCost: 50, potionSold: false,
    removeCost: 75, removed: false,
  };
}

export function buyShopCard(run, index) {
  const item = run.shop?.cards[index];
  if (!item || item.sold || run.gold < item.cost) return false;
  run.gold -= item.cost; item.sold = true;
  run.deck.push(item.inst);
  say(run, `Bought ${CARDS[item.inst.id].name}.`);
  return true;
}

export function buyShopRelic(run) {
  const s = run.shop;
  if (!s?.relic || s.relicSold || run.gold < s.relicCost) return false;
  run.gold -= s.relicCost; s.relicSold = true;
  gainRelic(run, s.relic);
  return true;
}

export function buyShopPotion(run) {
  const s = run.shop;
  if (!s || s.potionSold || run.gold < s.potionCost || run.potions.length >= potionSlots(run)) return false;
  run.gold -= s.potionCost; s.potionSold = true;
  run.potions.push(s.potion);
  return true;
}

export function removeCardAtShop(run, deckIndex) {
  const s = run.shop;
  if (!s || s.removed || run.gold < s.removeCost || !run.deck[deckIndex]) return false;
  run.gold -= s.removeCost; s.removed = true;
  const [gone] = run.deck.splice(deckIndex, 1);
  say(run, `Removed ${CARDS[gone.id].name} from your deck.`);
  return true;
}

export function restHeal(run) {
  const amount = heal(run, Math.floor(run.maxHp * 0.3));
  say(run, `You rest by the fire. Healed ${amount} HP.`);
  if (hasRelic(run, 'anvil')) upgradeRandom(run);
  leaveRoom(run);
}

export function restUpgrade(run, deckIndex) {
  const inst = run.deck[deckIndex];
  if (!inst || inst.up) return false;
  inst.up = true;
  say(run, `Upgraded ${CARDS[inst.id].name} → ${CARDS[inst.id].name}+.`);
  leaveRoom(run);
  return true;
}

function upgradeRandom(run) {
  const pool = run.deck.filter((c) => !c.up);
  if (pool.length) run.rng.pick(pool).up = true;
}

const EVENTS = [
  { id: 'shrine', icon: '⛩', title: 'Cinder Shrine', text: 'A shrine of fused coins. The ash whispers a price.',
    choices: [
      { label: 'Offer 50 gold → gain a relic', can: (r) => r.gold >= 50, apply: (r) => { r.gold -= 50; const id = randomRelic(r); if (id) gainRelic(r, id); } },
      { label: 'Pray → heal 12 HP', can: () => true, apply: (r) => heal(r, 12) },
      { label: 'Leave', can: () => true, apply: () => {} } ] },
  { id: 'forge', icon: '🔨', title: 'Abandoned Forge', text: 'The coals are still warm. One card could be reforged — or the forge bites.',
    choices: [
      { label: 'Reforge → upgrade 2 random cards', can: () => true, apply: (r) => { upgradeRandom(r); upgradeRandom(r); } },
      { label: 'Search the slag → +60 gold, lose 6 HP', can: () => true, apply: (r) => { gainGold(r, 60); r.hp = Math.max(1, r.hp - 6); } },
      { label: 'Leave', can: () => true, apply: () => {} } ] },
  { id: 'gambler', icon: '🎲', title: 'The Ash Gambler', text: '"Double or nothing, climber?" He rattles bone dice.',
    choices: [
      { label: 'Bet 40 gold → 50% win 90', can: (r) => r.gold >= 40, apply: (r) => { r.gold -= 40; if (r.rng.chance(0.5)) { gainGold(r, 90); say(r, 'You win the toss!'); } else say(r, 'The dice betray you.'); } },
      { label: 'Take his potion → random potion', can: (r) => r.potions.length < potionSlots(r), apply: (r) => r.potions.push(randomPotion(r)) },
      { label: 'Leave', can: () => true, apply: () => {} } ] },
  { id: 'library', icon: '📚', title: 'Burnt Library', text: 'One shelf survived the fire. Its pages hum with heat.',
    choices: [
      { label: 'Study → add a random rare card', can: () => true, apply: (r) => { const pool = DRAFTABLE.filter((id) => CARDS[id].rarity === 'rare'); r.deck.push({ id: r.rng.pick(pool), up: false }); } },
      { label: 'Rest among books → heal 18 HP', can: () => true, apply: (r) => heal(r, 18) },
      { label: 'Leave', can: () => true, apply: () => {} } ] },
];

function makeEvent(run) { return run.rng.pick(EVENTS); }

export function chooseEvent(run, index) {
  const choice = run.event?.choices[index];
  if (!choice || !choice.can(run)) return false;
  choice.apply(run);
  leaveRoom(run);
  return true;
}

export { FLOORS, reachableRooms };
