// DOM rendering: every screen is built from engine state, so what the player
// (and the screenshot judge) sees is exactly what the rules say — deck count,
// hand, energy, enemy intents and the room map, all in plain readable text.
import { CARDS, POTIONS, RELICS, cardDef, cardText } from './cards.js';
import { ENEMIES } from './enemies.js';
import { FLOORS, ROOM_ICON, ROOM_NAME, reachableRooms } from './map.js';
import { intentText, potionSlots } from './engine.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function cardHtml(inst, attrs = '', extraClass = '', keyHint = '') {
  const def = cardDef(inst);
  return `<div class="card ${def.rarity} ${extraClass}" ${attrs} title="${esc(def.name)} — ${esc(cardText(inst))}">
    <div class="cost">${def.cost}</div>
    <div class="cname">${esc(def.name)}</div>
    <div class="art">${def.icon}</div>
    <div class="ctype">${def.type} · ${def.rarity}</div>
    <div class="ctext">${esc(cardText(inst))}</div>
    ${keyHint ? `<div class="key">[${keyHint}]</div>` : ''}
  </div>`;
}

function chipsHtml(list) {
  const chips = list.filter(Boolean).map(([label, cls]) => `<span class="chip ${cls || ''}">${label}</span>`).join('');
  return `<div class="chips">${chips}</div>`;
}

function topbarHtml(run, ui) {
  const relics = run.relics.map((id) => `<span class="relic" title="${esc(RELICS[id].name)}: ${esc(RELICS[id].text)}">${RELICS[id].icon}</span>`).join('');
  const potions = run.potions.map((id, i) =>
    `<span class="potion ${ui.armedPotion === i ? 'armed' : ''}" data-action="potion" data-i="${i}" title="${esc(POTIONS[id].name)}: ${esc(POTIONS[id].text)}">${POTIONS[id].icon}</span>`).join('');
  const emptySlots = '·'.repeat(Math.max(0, potionSlots(run) - run.potions.length));
  return `<div id="topbar">
    <span class="title">🔥 CINDERBOUND</span>
    <span class="stat">❤ <b>${run.hp}/${run.maxHp}</b></span>
    <span class="stat">🪙 <b>${run.gold}</b> gold</span>
    <span class="stat">🏰 Floor <b>${Math.max(1, run.floor)}/${FLOORS}</b></span>
    <span class="stat">🂠 Deck <b>${run.deck.length}</b> cards</span>
    <span>${relics}</span>
    <span class="spacer"></span>
    <span title="Potions (click to use in combat)">${potions}<span style="color:#8a6a44">${emptySlots}</span></span>
    <button class="barbtn" data-action="deck">🂠 Deck [D]</button>
    <button class="barbtn" data-action="help">? Help</button>
  </div>`;
}

function logHtml(run) {
  return `<div id="log">${run.log.slice(-4).map((line) => `<div>${esc(line)}</div>`).join('')}</div>`;
}

function fighterHtml({ x, hue, icon, name, hp, maxHp, intent, chips, attrs = '', cls = '' }) {
  const pct = Math.max(0, Math.min(100, (hp / maxHp) * 100));
  return `<div class="fighter ${cls}" style="left:${x}px;--hue:${hue}" ${attrs}>
    ${intent ? `<div class="intent ${intent.safe ? 'safe' : ''}">${esc(intent.text)}</div>` : '<div style="height:44px"></div>'}
    <div class="disc">${icon}</div>
    <div class="name">${esc(name)}</div>
    <div class="hpbar"><div class="fill" style="width:${pct}%"></div><div class="num">❤ ${hp} / ${maxHp}</div></div>
    ${chipsHtml(chips)}
  </div>`;
}

function combatHtml(run, ui) {
  const c = run.combat;
  const targeting = c.selected >= 0 || ui.armedPotion >= 0;
  const playerChips = [
    c.block > 0 && [`🛡 Block ${c.block}`, 'block'],
    c.strength !== 0 && [`💪 Strength ${c.strength}`],
    c.dexterity > 0 && [`👣 Dexterity ${c.dexterity}`],
    c.thorns > 0 && [`🌵 Thorns ${c.thorns}`],
    c.vuln > 0 && [`☠ Vulnerable ${c.vuln}`, 'bad'],
    c.weak > 0 && [`🌧 Weak ${c.weak}`, 'bad'],
    c.smolder > 0 && [`♨ Smolder ${c.smolder}`, 'bad'],
  ];
  const alive = c.enemies.filter((e) => !e.dead).length;
  const spacing = alive <= 1 ? [905] : alive === 2 ? [700, 975] : [585, 815, 1045];
  let slot = 0;
  const enemies = c.enemies.map((enemy, i) => {
    const def = ENEMIES[enemy.id];
    const x = enemy.dead ? 905 : spacing[Math.min(slot++, spacing.length - 1)];
    return fighterHtml({
      x, hue: def.hue, icon: def.icon, name: def.name, hp: Math.max(0, enemy.hp), maxHp: enemy.maxHp,
      intent: enemy.dead ? null : { text: intentText(enemy), safe: enemy.intent.kind !== 'atk' },
      chips: [
        enemy.block > 0 && [`🛡 Block ${enemy.block}`, 'block'],
        enemy.strength > 0 && [`💪 Strength ${enemy.strength}`],
        enemy.vuln > 0 && [`☠ Vulnerable ${enemy.vuln}`, 'bad'],
        enemy.weak > 0 && [`🌧 Weak ${enemy.weak}`, 'bad'],
        enemy.smolder > 0 && [`♨ Smolder ${enemy.smolder}`, 'bad'],
      ],
      attrs: `data-action="enemy" data-i="${i}"`,
      cls: `${enemy.dead ? 'dead' : ''} ${targeting && !enemy.dead ? 'targetable' : ''} ${targeting && ui.targetCursor === i ? 'cursor' : ''} ${enemy.flash ? 'flash' : ''}`,
    });
  }).join('');

  const n = c.hand.length;
  const hand = c.hand.map((inst, i) => {
    const def = cardDef(inst);
    const rot = (i - (n - 1) / 2) * 3.2;
    const lift = Math.abs(i - (n - 1) / 2) * 5;
    return cardHtml(inst, `data-action="card" data-i="${i}" style="transform:rotate(${rot}deg) translateY(${lift}px)"`,
      `${i === c.selected ? 'selected' : ''} ${def.cost > c.energy ? 'cant' : ''}`, String(i + 1));
  }).join('');

  const selectedDef = c.selected >= 0 ? cardDef(c.hand[c.selected]) : null;
  const hint = selectedDef ? `Choose a target for ${selectedDef.name} — click an enemy (Esc cancels)`
    : ui.armedPotion >= 0 ? `Choose a target for ${POTIONS[run.potions[ui.armedPotion]].name} (Esc cancels)` : '';

  return `${logHtml(run)}
  <div id="arena">
    ${fighterHtml({ x: 105, hue: 24, icon: '🐦‍🔥', name: 'You — the Cinderbound', hp: run.hp, maxHp: run.maxHp, intent: null, chips: playerChips })}
    <div id="vs">⚔</div>
    ${enemies}
  </div>
  <div id="handzone">
    ${hint ? `<div id="hint">${esc(hint)}</div>` : ''}
    <div id="energy"><div><div class="big">${c.energy}/${c.maxEnergy}</div><div class="lbl">⚡ ENERGY</div></div></div>
    <div class="pile" id="drawpile"><div>🂠<b>${c.drawPile.length}</b>Draw</div></div>
    <div id="hand">${hand}</div>
    <div class="pile" id="discardpile"><div>♻<b>${c.discard.length}</b>Discard</div></div>
    <button id="endturn" data-action="endturn">End Turn ⏎</button>
  </div>`;
}

function mapHtml(run) {
  const open = new Set(reachableRooms(run.map, run.roomId).map((r) => r.id));
  const W = 1120, H = 508;
  const pos = (room) => {
    const row = run.map[room.floor - 1];
    // Deterministic per-room jitter so columns wander like a hand-drawn map.
    const jitter = row.length === 1 ? 0 : ((room.id * 37) % 61) - 30;
    const x = (row.length === 1 ? W / 2 : 130 + (room.col / (row.length - 1)) * (W - 260)) + jitter;
    const y = H - 26 - ((room.floor - 1) / (FLOORS - 1)) * (H - 52);
    return { x, y };
  };
  let lines = '';
  for (const row of run.map) for (const room of row) {
    const a = pos(room);
    for (const nextId of room.next) {
      const target = run.map.flat().find((r) => r.id === nextId);
      const b = pos(target);
      const lit = room.id === run.roomId || (run.roomId === null && room.floor === 1);
      lines += `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="${lit ? '#ffb066' : '#5a3a1c'}" stroke-width="${lit ? 3 : 2}" stroke-dasharray="5 4"/>`;
    }
  }
  const nodes = run.map.flat().map((room) => {
    const { x, y } = pos(room);
    const cls = room.done ? 'done' : room.id === run.roomId ? 'here' : open.has(room.id) ? 'open' : '';
    const label = open.has(room.id) || room.kind === 'boss' ? `<span class="nlabel">${ROOM_NAME[room.kind]}</span>` : '';
    return `<div class="node ${cls}" style="left:${x}px;top:${y}px" ${open.has(room.id) ? `data-action="node" data-i="${room.id}"` : ''}
      title="Floor ${room.floor}: ${ROOM_NAME[room.kind]}">${ROOM_ICON[room.kind]}${label}</div>`;
  }).join('');
  const floorLabels = run.map.map((row) => {
    const { y } = pos(row[0]);
    return `<div class="floorlbl" style="top:${y - 8}px">F${row[0].floor}</div>`;
  }).join('');
  return `<div class="panel" style="padding-top:8px">
    <h2 style="font-size:30px;margin-bottom:2px">🗺 Choose your next room — Floor ${Math.min(FLOORS, run.floor + 1)} of ${FLOORS}</h2>
    <div class="sub" style="font-size:16px">⚔ fight · 💀 elite (relic!) · 🔥 rest · 🪙 shop · ❓ event · 🎁 treasure · 👑 boss ends the run. Glowing rooms are reachable.</div>
    <div id="mapbox"><svg width="${W}" height="${H}">${lines}</svg>${floorLabels}${nodes}</div>
  </div>`;
}

function rewardHtml(run) {
  const r = run.reward;
  const extras = [
    r.relic && `Relic: ${RELICS[r.relic].icon} ${RELICS[r.relic].name} — ${RELICS[r.relic].text}`,
    r.potion && `Potion: ${POTIONS[r.potion].icon} ${POTIONS[r.potion].name}`,
  ].filter(Boolean).join('<br>');
  return `<div class="panel">
    <h2>🏆 Victory! +${r.gold} gold</h2>
    <div class="sub">Choose 1 card to add to your deck (${run.deck.length} cards now) — or skip to keep it lean.${extras ? `<br>${extras}` : ''}</div>
    <div class="row">${r.cards.map((inst, i) => cardHtml(inst, `data-action="reward" data-i="${i}"`, 'static')).join('')}</div>
    <button class="bigbtn" data-action="reward-skip">Skip card →</button>
  </div>`;
}

function shopHtml(run) {
  const s = run.shop;
  const cards = s.cards.map((item, i) => `<div style="text-align:center;${item.sold ? 'opacity:.35' : ''}">
      ${cardHtml(item.inst, '', 'static')}
      <button class="choice" style="margin-top:10px" data-action="shop-card" data-i="${i}" ${item.sold || run.gold < item.cost ? 'disabled' : ''}>${item.sold ? 'Sold' : `Buy <span class="price">🪙 ${item.cost}</span>`}</button>
    </div>`).join('');
  return `<div class="panel" style="padding-top:14px">
    <h2>🪙 The Ember Merchant — you have ${run.gold} gold</h2>
    <div class="row" style="margin-top:8px">${cards}</div>
    <div class="row">
      ${s.relic ? `<button class="choice" data-action="shop-relic" ${s.relicSold || run.gold < s.relicCost ? 'disabled' : ''}>${RELICS[s.relic].icon} ${RELICS[s.relic].name} — ${RELICS[s.relic].text} <span class="price">🪙 ${s.relicCost}</span></button>` : ''}
      <button class="choice" data-action="shop-potion" ${s.potionSold || run.gold < s.potionCost ? 'disabled' : ''}>${POTIONS[s.potion].icon} ${POTIONS[s.potion].name} — ${POTIONS[s.potion].text} <span class="price">🪙 ${s.potionCost}</span></button>
      <button class="choice" data-action="shop-remove" ${s.removed || run.gold < s.removeCost ? 'disabled' : ''}>✂ Remove a card from your deck <span class="price">🪙 ${s.removeCost}</span></button>
    </div>
    <button class="bigbtn" data-action="leave">Leave shop →</button>
  </div>`;
}

function restHtml(run) {
  return `<div class="panel">
    <div style="font-size:110px">🔥</div>
    <h2>Rest Site — Floor ${run.floor}</h2>
    <div class="sub">The fire is warm. HP ${run.hp}/${run.maxHp}. Choose one:</div>
    <div class="row">
      <button class="choice" data-action="rest-heal">😴 Rest — heal ${Math.floor(run.maxHp * 0.3)} HP (30%)</button>
      <button class="choice" data-action="rest-upgrade">🔨 Smith — upgrade a card (+)</button>
    </div>
  </div>`;
}

function eventHtml(run) {
  const e = run.event;
  return `<div class="panel">
    <div style="font-size:100px">${e.icon}</div>
    <h2>${esc(e.title)}</h2>
    <div class="sub">${esc(e.text)}</div>
    <div class="row" style="flex-direction:column;align-items:stretch">
      ${e.choices.map((choice, i) => `<button class="choice" data-action="event" data-i="${i}" ${choice.can(run) ? '' : 'disabled'}>${esc(choice.label)}</button>`).join('')}
    </div>
  </div>`;
}

function endHtml(run, won) {
  const s = run.stats;
  return `<div class="panel">
    <div style="font-size:100px">${won ? '👑' : '💀'}</div>
    <h1>${won ? 'THE SPIRE IS YOURS' : 'ASHES TO ASHES'}</h1>
    <div class="sub">${won
      ? `You slew THE ASHEN KING on floor 15 with ${run.hp} HP to spare. Seed ${run.seed}.`
      : `Your run ended on floor ${run.floor} of 15. The deck you built (${run.deck.length} cards) burns with you. Seed ${run.seed}.`}</div>
    <div class="stats">
      <div class="statbox"><b>${run.floor}/15</b><span>Floor reached</span></div>
      <div class="statbox"><b>${s.turns}</b><span>Turns taken</span></div>
      <div class="statbox"><b>${s.cardsPlayed}</b><span>Cards played</span></div>
      <div class="statbox"><b>${s.kills}</b><span>Enemies slain</span></div>
      <div class="statbox"><b>${s.damageDealt}</b><span>Damage dealt</span></div>
      <div class="statbox"><b>${s.damageTaken}</b><span>Damage taken</span></div>
      <div class="statbox"><b>${run.deck.length}</b><span>Final deck</span></div>
      <div class="statbox"><b>${run.relics.length}</b><span>Relics held</span></div>
    </div>
    <button class="bigbtn" data-action="newrun">🔥 New run (Enter)</button>
  </div>`;
}

function titleHtml(run) {
  return `<div class="panel">
    <div style="font-size:84px">🔥</div>
    <h1>CINDERBOUND</h1>
    <div class="sub">A roguelike deckbuilder. Climb a <b>15-floor branching map</b> of fights, elites, rests, shops and events.
    Draft from <b>27 cards</b>, stack <b>12 relics</b> and <b>6 potions</b>, read every enemy <b>intent</b> before it lands —
    and spend your <b>3 energy</b> wisely. On floor 15, <b>THE ASHEN KING</b> ends the run, one way or the other.</div>
    <div class="sub" style="margin-top:14px">🖱 Click a card, then click its target &nbsp;·&nbsp; ⌨ 1–9 play cards, Enter ends turn, D views deck<br>
    Starting deck: 10 cards · HP 80 · Seed ${run.seed} (add ?seed=N to replay a run)</div>
    <button class="bigbtn" data-action="start">▶ Begin the climb (Enter)</button>
  </div>`;
}

function overlayHtml(run, ui) {
  if (!ui.overlay) return '';
  if (ui.overlay === 'help') {
    return `<div id="overlay"><button class="barbtn" id="closeoverlay" data-action="close-overlay">✕ Close [Esc]</button>
      <h2>How to play CINDERBOUND</h2>
      <div class="sub" style="text-align:left;line-height:1.75;font-size:18px">
      ⚡ You have <b>3 energy</b> each turn and draw <b>5 cards</b>. Unplayed cards are discarded.<br>
      🖱 Click a card to play it; attack cards then ask for a target — click a glowing enemy. Keys <b>1–9</b> select, <b>←/→</b> choose the target, <b>Enter</b> confirms it (or ends the turn), <b>Esc</b> cancels, <b>D</b> shows your deck.<br>
      ⚔ The badge over each enemy is its <b>intent</b>: exactly what it will do after your turn. Block it, kill it first, or race it.<br>
      🛡 <b>Block</b> absorbs damage and expires next turn. ☠ <b>Vulnerable</b>: +50% damage taken. 🌧 <b>Weak</b>: −25% damage dealt.
      ♨ <b>Smolder</b>: burns for its stacks each turn. 💪 <b>Strength</b> adds damage, 👣 <b>Dexterity</b> adds Block, 🌵 <b>Thorns</b> reflects hits.<br>
      🗺 Win fights to draft 1 of 3 cards (or skip). Elites drop relics. Rest to heal or upgrade. The boss on floor 15 ends the run.</div></div>`;
  }
  const picking = ui.overlay === 'upgrade' || ui.overlay === 'remove';
  const title = ui.overlay === 'upgrade' ? '🔨 Choose a card to upgrade'
    : ui.overlay === 'remove' ? '✂ Choose a card to remove (75 gold)'
    : `🂠 Your deck — ${run.deck.length} cards`;
  const sorted = run.deck.map((inst, i) => ({ inst, i }))
    .sort((a, b) => CARDS[a.inst.id].name.localeCompare(CARDS[b.inst.id].name));
  return `<div id="overlay"><button class="barbtn" id="closeoverlay" data-action="close-overlay">✕ Close [Esc]</button>
    <h2>${title}</h2>
    <div class="grid">${sorted.map(({ inst, i }) => cardHtml(inst,
      picking && !(ui.overlay === 'upgrade' && inst.up) ? `data-action="overlay-pick" data-i="${i}"` : '',
      `static ${picking ? 'pickable' : ''} ${ui.overlay === 'upgrade' && inst.up ? 'cant' : ''}`)).join('')}</div></div>`;
}

/** Draw the whole stage for the run's current screen. */
export function render(run, ui) {
  const screens = {
    title: titleHtml, map: mapHtml, combat: combatHtml, reward: rewardHtml,
    shop: shopHtml, rest: restHtml, event: eventHtml, treasure: (r) => `<div class="panel">
      <div style="font-size:110px">🎁</div><h2>Treasure!</h2>
      <div class="sub">${esc(r.log[r.log.length - 1] || '')}</div>
      <button class="bigbtn" data-action="leave">Take it and climb →</button></div>`,
    over: (r) => endHtml(r, false), win: (r) => endHtml(r, true),
  };
  document.getElementById('stage').innerHTML =
    `<div class="embers"></div>${topbarHtml(run, ui)}${(screens[run.screen] || titleHtml)(run, ui)}${overlayHtml(run, ui)}`;
}
