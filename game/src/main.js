// Input and wiring: mouse clicks and keyboard shortcuts drive the engine,
// render.js redraws after every action. ?shot=cover|map|shop|boss stages the
// screenshot scenes; ?seed=N replays a run exactly.
import { cardDef, POTIONS } from './cards.js';
import {
  buyShopCard, buyShopPotion, buyShopRelic, chooseEvent, endTurn, enterRoom,
  leaveRoom, newRun, playCard, removeCardAtShop, restHeal, restUpgrade,
  startRun, takeRewardCard, usePotion,
} from './engine.js';
import { seedFromUrl } from './random.js';
import { render } from './render.js';
import { stageShot } from './shots.js';
import { sfx } from './audio.js';

const params = new URLSearchParams(location.search);
const seed = seedFromUrl();
let run = stageShot(params.get('shot'), seed) || newRun(seed);
const ui = { overlay: null, armedPotion: -1, targetCursor: -1 };

function draw() {
  if (run.combat) for (const e of run.combat.enemies) e.flash = 0;
  render(run, ui);
}

function fitStage() {
  const scale = Math.min(innerWidth / 1280, innerHeight / 720);
  document.getElementById('stage').style.transform = `scale(${scale})`;
}
addEventListener('resize', fitStage);
fitStage();

function afterAction(before) {
  if (run.screen === 'win' && before !== 'win') sfx.win();
  else if (run.screen === 'over' && before !== 'over') sfx.lose();
  else if (run.screen === 'reward' && before !== 'reward') sfx.gold();
  draw();
}

/** Clicking a card: targeted cards arm targeting, others play immediately. */
function clickCard(index) {
  const c = run.combat;
  if (!c) return;
  const inst = c.hand[index];
  if (!inst) return;
  const def = cardDef(inst);
  if (def.cost > c.energy) { sfx.block(); return; }
  if (def.target === 'enemy' && c.selected !== index) {
    c.selected = index;
    ui.armedPotion = -1;
    ui.targetCursor = c.enemies.findIndex((e) => !e.dead);
    sfx.card();
    draw();
    return;
  }
  const before = run.screen;
  const firstAlive = c.enemies.findIndex((e) => !e.dead);
  if (playCard(run, index, firstAlive)) sfx.hit();
  afterAction(before);
}

function clickEnemy(index) {
  const c = run.combat;
  if (!c) return;
  const before = run.screen;
  if (ui.armedPotion >= 0) {
    if (usePotion(run, ui.armedPotion, index)) sfx.hit();
    ui.armedPotion = -1;
  } else if (c.selected >= 0) {
    if (playCard(run, c.selected, index)) sfx.hit();
  }
  afterAction(before);
}

function clickPotion(index) {
  if (run.screen !== 'combat') return;
  const def = POTIONS[run.potions[index]];
  if (!def) return;
  if (def.target === 'enemy') {
    ui.armedPotion = ui.armedPotion === index ? -1 : index;
    if (run.combat) run.combat.selected = -1;
    sfx.card();
    draw();
  } else {
    const before = run.screen;
    if (usePotion(run, index)) sfx.gold();
    afterAction(before);
  }
}

const ACTIONS = {
  start: () => { startRun(run); sfx.turn(); },
  newrun: () => { run = newRun((Math.random() * 0xffffffff) >>> 0); startRun(run); sfx.turn(); },
  node: (i) => { if (enterRoom(run, i)) sfx.turn(); },
  card: (i) => clickCard(i),
  enemy: (i) => clickEnemy(i),
  potion: (i) => clickPotion(i),
  endturn: () => { const before = run.screen; const hp = run.hp; if (endTurn(run)) (run.hp < hp ? sfx.hurt : sfx.turn)(); afterAction(before); },
  reward: (i) => { takeRewardCard(run, i); sfx.gold(); },
  'reward-skip': () => takeRewardCard(run, -1),
  'shop-card': (i) => { if (buyShopCard(run, i)) sfx.gold(); },
  'shop-relic': () => { if (buyShopRelic(run)) sfx.gold(); },
  'shop-potion': () => { if (buyShopPotion(run)) sfx.gold(); },
  'shop-remove': () => { ui.overlay = 'remove'; },
  'rest-heal': () => { restHeal(run); sfx.gold(); },
  'rest-upgrade': () => { ui.overlay = 'upgrade'; },
  event: (i) => { chooseEvent(run, i); sfx.turn(); },
  leave: () => { leaveRoom(run); sfx.turn(); },
  deck: () => { ui.overlay = 'deck'; },
  help: () => { ui.overlay = 'help'; },
  'close-overlay': () => { ui.overlay = null; },
  'overlay-pick': (i) => {
    if (ui.overlay === 'upgrade' && restUpgrade(run, i)) sfx.gold();
    else if (ui.overlay === 'remove' && removeCardAtShop(run, i)) sfx.gold();
    ui.overlay = null;
  },
};

document.getElementById('stage').addEventListener('click', (event) => {
  const el = event.target.closest('[data-action]');
  if (!el) return;
  const action = ACTIONS[el.dataset.action];
  if (!action) return;
  const before = run.screen;
  action(Number(el.dataset.i ?? -1));
  afterAction(before);
});

addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    ui.overlay = null;
    ui.armedPotion = -1;
    if (run.combat) run.combat.selected = -1;
    draw();
    return;
  }
  if (ui.overlay) return;
  if (event.key === 'd' || event.key === 'D') { ui.overlay = 'deck'; draw(); return; }
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    // While a targeted card or potion is armed, Enter confirms the target
    // under the arrow-key cursor instead of ending the turn.
    if (run.screen === 'combat' && (run.combat.selected >= 0 || ui.armedPotion >= 0) && ui.targetCursor >= 0) {
      clickEnemy(ui.targetCursor);
      ui.targetCursor = -1;
      return;
    }
    if (run.screen === 'title') ACTIONS.start();
    else if (run.screen === 'over' || run.screen === 'win') ACTIONS.newrun();
    else if (run.screen === 'combat') { ACTIONS.endturn(); return; }
    draw();
    return;
  }
  if (run.screen === 'combat' && /^[1-9]$/.test(event.key)) {
    clickCard(Number(event.key) - 1);
    return;
  }
  if (run.screen === 'combat' && (run.combat.selected >= 0 || ui.armedPotion >= 0)
      && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) {
    // Arrow keys move the target cursor between living enemies; Enter confirms.
    const alive = run.combat.enemies.map((e, i) => (e.dead ? -1 : i)).filter((i) => i >= 0);
    if (!alive.length) return;
    const at = alive.indexOf(ui.targetCursor);
    const step = event.key === 'ArrowRight' ? 1 : -1;
    ui.targetCursor = alive[(at + step + alive.length) % alive.length];
    sfx.card();
    draw();
  }
});

draw();
