// The card pool: 27 distinct cards (3 starter + 24 draftable) across three
// rarities, plus 12 relics and 6 potions. Every card is data: cost, type,
// target and a list of effects the combat engine interprets, so a card's text
// and its behaviour can never disagree. `up` is the upgraded version's patch.
//
// Effect kinds: dmg (hits xN), block, draw, energy, vuln, weak, smolder,
// strength, dexterity, thorns, heal, gold, exhaustSelf is a flag not an effect.
// target: 'enemy' | 'all' | 'self' | 'none'. Powers stay in play all combat.

export const CARDS = {
  // ---- starter deck (10 cards: 5 jab, 4 guard, 1 kindle) ----
  jab:      { name: 'Ember Jab',    cost: 1, type: 'Attack', rarity: 'starter', target: 'enemy', icon: '🔥', fx: [{ k: 'dmg', v: 6 }], up: { fx: [{ k: 'dmg', v: 9 }] } },
  guard:    { name: 'Soot Guard',   cost: 1, type: 'Skill',  rarity: 'starter', target: 'self',  icon: '🛡', fx: [{ k: 'block', v: 5 }], up: { fx: [{ k: 'block', v: 8 }] } },
  kindle:   { name: 'Kindle',       cost: 0, type: 'Skill',  rarity: 'starter', target: 'enemy', icon: '✨', fx: [{ k: 'vuln', v: 2 }], up: { fx: [{ k: 'vuln', v: 3 }] } },

  // ---- common (10) ----
  cleave:   { name: 'Ash Cleave',   cost: 1, type: 'Attack', rarity: 'common', target: 'all',   icon: '🪓', fx: [{ k: 'dmg', v: 5 }], up: { fx: [{ k: 'dmg', v: 8 }] } },
  twin:     { name: 'Twin Sparks',  cost: 1, type: 'Attack', rarity: 'common', target: 'enemy', icon: '⚡', fx: [{ k: 'dmg', v: 4, hits: 2 }], up: { fx: [{ k: 'dmg', v: 5, hits: 2 }] } },
  shove:    { name: 'Cinder Shove', cost: 1, type: 'Attack', rarity: 'common', target: 'enemy', icon: '💥', fx: [{ k: 'dmg', v: 7 }, { k: 'weak', v: 1 }], up: { fx: [{ k: 'dmg', v: 10 }, { k: 'weak', v: 1 }] } },
  brace:    { name: 'Brace',        cost: 1, type: 'Skill',  rarity: 'common', target: 'self',  icon: '🧱', fx: [{ k: 'block', v: 8 }], up: { fx: [{ k: 'block', v: 11 }] } },
  douse:    { name: 'Douse',        cost: 1, type: 'Skill',  rarity: 'common', target: 'enemy', icon: '🌧', fx: [{ k: 'weak', v: 2 }, { k: 'block', v: 4 }], up: { fx: [{ k: 'weak', v: 3 }, { k: 'block', v: 6 }] } },
  stoke:    { name: 'Stoke',        cost: 0, type: 'Skill',  rarity: 'common', target: 'enemy', icon: '♨', fx: [{ k: 'smolder', v: 4 }], up: { fx: [{ k: 'smolder', v: 6 }] } },
  breath:   { name: 'Second Breath',cost: 1, type: 'Skill',  rarity: 'common', target: 'self',  icon: '🌬', fx: [{ k: 'draw', v: 2 }], up: { fx: [{ k: 'draw', v: 3 }] } },
  surge:    { name: 'Surge',        cost: 0, type: 'Skill',  rarity: 'common', target: 'self',  icon: '🔋', exhaust: true, fx: [{ k: 'energy', v: 1 }], up: { fx: [{ k: 'energy', v: 2 }] } },
  pommel:   { name: 'Pommel',       cost: 1, type: 'Attack', rarity: 'common', target: 'enemy', icon: '🔨', fx: [{ k: 'dmg', v: 5 }, { k: 'draw', v: 1 }], up: { fx: [{ k: 'dmg', v: 7 }, { k: 'draw', v: 2 }] } },
  wall:     { name: 'Ash Wall',     cost: 2, type: 'Skill',  rarity: 'common', target: 'self',  icon: '🏰', fx: [{ k: 'block', v: 14 }], up: { fx: [{ k: 'block', v: 18 }] } },

  // ---- uncommon (9) ----
  flurry:   { name: 'Flurry',       cost: 1, type: 'Attack', rarity: 'uncommon', target: 'enemy', icon: '🌪', fx: [{ k: 'dmg', v: 3, hits: 3 }], up: { fx: [{ k: 'dmg', v: 4, hits: 3 }] } },
  immolate: { name: 'Immolate',     cost: 2, type: 'Attack', rarity: 'uncommon', target: 'all',   icon: '☄', fx: [{ k: 'dmg', v: 11 }], up: { fx: [{ k: 'dmg', v: 15 }] } },
  brand:    { name: 'Brand',        cost: 1, type: 'Attack', rarity: 'uncommon', target: 'enemy', icon: '🔱', fx: [{ k: 'dmg', v: 6 }, { k: 'vuln', v: 2 }], up: { fx: [{ k: 'dmg', v: 8 }, { k: 'vuln', v: 3 }] } },
  pyre:     { name: 'Funeral Pyre', cost: 1, type: 'Skill',  rarity: 'uncommon', target: 'all',   icon: '🕯', fx: [{ k: 'smolder', v: 5 }], up: { fx: [{ k: 'smolder', v: 8 }] } },
  temper:   { name: 'Temper',       cost: 1, type: 'Power',  rarity: 'uncommon', target: 'self',  icon: '💪', fx: [{ k: 'strength', v: 2 }], up: { fx: [{ k: 'strength', v: 3 }] } },
  footwork: { name: 'Footwork',     cost: 1, type: 'Power',  rarity: 'uncommon', target: 'self',  icon: '👣', fx: [{ k: 'dexterity', v: 2 }], up: { fx: [{ k: 'dexterity', v: 3 }] } },
  thorncoat:{ name: 'Thorn Coat',   cost: 1, type: 'Power',  rarity: 'uncommon', target: 'self',  icon: '🌵', fx: [{ k: 'thorns', v: 3 }], up: { fx: [{ k: 'thorns', v: 5 }] } },
  riposte:  { name: 'Riposte',      cost: 1, type: 'Skill',  rarity: 'uncommon', target: 'self',  icon: '🤺', fx: [{ k: 'block', v: 7 }, { k: 'draw', v: 1 }], up: { fx: [{ k: 'block', v: 10 }, { k: 'draw', v: 1 }] } },
  bloodprice:{ name: 'Blood Price', cost: 0, type: 'Skill',  rarity: 'uncommon', target: 'self',  icon: '🩸', fx: [{ k: 'selfdmg', v: 3 }, { k: 'energy', v: 1 }, { k: 'draw', v: 2 }], up: { fx: [{ k: 'selfdmg', v: 3 }, { k: 'energy', v: 1 }, { k: 'draw', v: 3 }] } },

  // ---- rare (5) ----
  nova:     { name: 'Nova Heart',   cost: 3, type: 'Attack', rarity: 'rare', target: 'all',   icon: '🌟', fx: [{ k: 'dmg', v: 18 }, { k: 'smolder', v: 4 }], up: { fx: [{ k: 'dmg', v: 24 }, { k: 'smolder', v: 6 }] } },
  execution:{ name: 'Execution',    cost: 2, type: 'Attack', rarity: 'rare', target: 'enemy', icon: '⚔', fx: [{ k: 'dmg', v: 16 }], up: { fx: [{ k: 'dmg', v: 22 }] } },
  furnace:  { name: 'Inner Furnace',cost: 2, type: 'Power',  rarity: 'rare', target: 'self',  icon: '🏭', fx: [{ k: 'energyPerTurn', v: 1 }], up: { cost: 1 } },
  phoenix:  { name: 'Phoenix Down', cost: 1, type: 'Skill',  rarity: 'rare', target: 'self',  icon: '🕊', exhaust: true, fx: [{ k: 'heal', v: 12 }, { k: 'block', v: 8 }], up: { fx: [{ k: 'heal', v: 18 }, { k: 'block', v: 12 }] } },
  wildfire: { name: 'Wildfire',     cost: 1, type: 'Power',  rarity: 'rare', target: 'self',  icon: '🔆', fx: [{ k: 'smolderPerTurn', v: 3 }], up: { fx: [{ k: 'smolderPerTurn', v: 5 }] } },
};

export const STARTER_DECK = ['jab', 'jab', 'jab', 'jab', 'jab', 'guard', 'guard', 'guard', 'guard', 'kindle'];
export const DRAFTABLE = Object.keys(CARDS).filter((id) => CARDS[id].rarity !== 'starter');

/** The effective definition of a card instance ({id, up}) with upgrade applied. */
export function cardDef(inst) {
  const base = CARDS[inst.id];
  if (!inst.up || !base.up) return base;
  return { ...base, ...base.up, name: base.name + '+' };
}

const FX_TEXT = {
  dmg: (e) => `Deal ${e.v}${e.hits ? `×${e.hits}` : ''} damage${''}`,
  block: (e) => `Gain ${e.v} Block`,
  draw: (e) => `Draw ${e.v} card${e.v > 1 ? 's' : ''}`,
  energy: (e) => `Gain ${e.v} Energy`,
  vuln: (e) => `Apply ${e.v} Vulnerable`,
  weak: (e) => `Apply ${e.v} Weak`,
  smolder: (e) => `Apply ${e.v} Smolder`,
  strength: (e) => `Gain ${e.v} Strength`,
  dexterity: (e) => `Gain ${e.v} Dexterity`,
  thorns: (e) => `Gain ${e.v} Thorns`,
  heal: (e) => `Heal ${e.v} HP`,
  selfdmg: (e) => `Lose ${e.v} HP`,
  energyPerTurn: (e) => `Gain ${e.v} Energy each turn`,
  smolderPerTurn: (e) => `All enemies gain ${e.v} Smolder each turn`,
};

/** Rules text generated from the same effect list the engine executes. */
export function cardText(inst) {
  const def = cardDef(inst);
  const parts = def.fx.map((e) => FX_TEXT[e.k](e) + (e.k === 'dmg' && def.target === 'all' ? ' to ALL' : '') + (e.k === 'smolder' && def.target === 'all' ? ' to ALL' : ''));
  if (def.exhaust) parts.push('Exhaust');
  return parts.join('. ') + '.';
}

export const RELICS = {
  emberheart: { name: 'Ember Heart', icon: '❤', text: 'Heal 6 HP after every fight.' },
  warbanner:  { name: 'War Banner', icon: '🚩', text: 'Start each combat with 1 Strength.' },
  ironboots:  { name: 'Iron Boots', icon: '🥾', text: 'Start each combat with 8 Block.' },
  coinpurse:  { name: 'Coin Purse', icon: '👛', text: 'Gain 25% more gold.' },
  lens:       { name: 'Seer Lens', icon: '🔍', text: 'Draw 1 extra card on turn 1.' },
  thornring:  { name: 'Thorn Ring', icon: '💍', text: 'Start each combat with 2 Thorns.' },
  anvil:      { name: 'Pocket Anvil', icon: '⚒', text: 'Resting also upgrades a random card.' },
  flaskbelt:  { name: 'Flask Belt', icon: '🧪', text: '+1 potion slot (4 total).' },
  bloodstone: { name: 'Bloodstone', icon: '♦', text: 'Heal 2 HP whenever an enemy dies.' },
  hourglass:  { name: 'Hourglass', icon: '⏳', text: 'Gain 1 Energy on turn 1.' },
  ashcloak:   { name: 'Ash Cloak', icon: '🧥', text: 'Enemies start combat with 1 Weak.' },
  crown:      { name: 'Cinder Crown', icon: '👑', text: '+10 max HP. Heal 10 now.' },
};

export const POTIONS = {
  fire:     { name: 'Fire Flask', icon: '🧨', target: 'enemy', text: 'Deal 20 damage.' },
  block:    { name: 'Stone Skin', icon: '🪨', target: 'self', text: 'Gain 12 Block.' },
  energy:   { name: 'Spark Tonic', icon: '⚡', target: 'self', text: 'Gain 2 Energy.' },
  heal:     { name: 'Mending Draught', icon: '🍵', target: 'self', text: 'Heal 15 HP.' },
  smolder:  { name: 'Oil Flask', icon: '🛢', target: 'all', text: 'Apply 8 Smolder to ALL.' },
  strength: { name: 'Giant Strength', icon: '🦍', target: 'self', text: 'Gain 2 Strength.' },
};
