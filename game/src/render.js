// All DOM drawing for Emberfall. main.js owns the rules; this file owns
// what the table looks like: cards, flame meters, hand backs, banners.
import { SUITS } from './deck.js';

// Small inline SVG glyphs, one per suit: shape AND colour carry the suit,
// so a card is readable even before its name is read.
export function suitSvg(suit, size = 26) {
  const color = SUITS[suit].color;
  const open = `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true">`;
  if (suit === 'ember') {
    return `${open}<path d="M12 2 L22 21 L2 21 Z" fill="${color}"/></svg>`;
  }
  if (suit === 'tide') {
    return `${open}<path d="M12 2 C12 2 4 12 4 16 A8 8 0 0 0 20 16 C20 12 12 2 12 2 Z" fill="${color}"/></svg>`;
  }
  if (suit === 'gale') {
    return `${open}<path d="M12 12 m-2 0 a2 2 0 1 1 4 0 a4 4 0 1 1 -8 0 a6 6 0 1 1 12 0 a8 8 0 1 1 -16 0" fill="none" stroke="${color}" stroke-width="2.4" stroke-linecap="round"/></svg>`;
  }
  return `${open}<rect x="3" y="3" width="18" height="18" rx="2" fill="${color}"/></svg>`;
}

function flameSvg(size = 18) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 C13 6 18 8 18 14 A6 6 0 0 1 6 14 C6 10 8 8 9 6 C10 8 11 8 11 6 C11 4 12 3 12 2 Z" fill="#f5a623"/><path d="M12 10 C13 12 15 13 15 16 A3 3 0 0 1 9 16 C9 13 11 12 12 10 Z" fill="#e5484d"/></svg>`;
}

function el(tag, className, html = '') {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (html) node.innerHTML = html;
  return node;
}

// One face-up card. `clickable` cards get a key hint (1-7) and a click
// handler attached by main.js through the data-uid attribute.
export function buildCardEl(card, index = 0) {
  const suit = SUITS[card.suit];
  const node = el('article', `card suit-${card.suit}`);
  node.dataset.uid = card.uid;
  node.tabIndex = 0;
  node.setAttribute('role', 'button');
  node.setAttribute('aria-label', `${card.name}, ${suit.name}, cost ${card.cost}. ${card.text}`);
  const stats = [];
  if (card.damage > 0) stats.push(`<span class="stat dmg">ATK ${card.damage}</span>`);
  if (card.block > 0) stats.push(`<span class="stat blk">BLK ${card.block}</span>`);
  if (card.heal > 0) stats.push(`<span class="stat heal">HEAL ${card.heal}</span>`);
  if (card.draw > 0) stats.push(`<span class="stat draw">DRAW ${card.draw}</span>`);
  node.innerHTML = `
    <div class="card-cost" title="Energy cost">${card.cost}</div>
    <div class="card-key">${index + 1}</div>
    <div class="card-suit">${suitSvg(card.suit, 22)}<span>${suit.name}</span></div>
    <div class="card-name">${card.name}</div>
    <div class="card-art">${suitSvg(card.suit, 64)}</div>
    <div class="card-text">${card.text}</div>
    <div class="card-stats">${stats.join('')}</div>`;
  return node;
}

function buildCardBack() {
  const node = el('div', 'card-back');
  node.innerHTML = `<div class="back-flame">${flameSvg(26)}</div>`;
  return node;
}

function flameMeter(fighter, label, hit) {
  const pct = Math.max(0, Math.min(100, (fighter.flame / fighter.maxFlame) * 100));
  const wrap = el('div', 'flame-meter');
  wrap.innerHTML = `
    <div class="flame-label">${flameSvg(18)}<strong>${label}</strong>
      <span class="flame-num">${fighter.flame} / ${fighter.maxFlame}</span>
      ${fighter.block > 0 ? `<span class="block-badge">BLK ${fighter.block}</span>` : ''}
    </div>
    <div class="flame-bar${hit ? ' hit-flash' : ''}"><div class="flame-fill" style="width:${pct}%"></div></div>`;
  return wrap;
}

// Draw the whole table from a state object. Called after every action, so
// the screen is always a pure picture of the state.
export function renderTable(state, root) {
  root.innerHTML = '';
  const table = el('div', 'table');

  const foeRow = el('section', 'row foe-row');
  foeRow.appendChild(el('div', 'fighter-name', `<span class="warden-mark">◈</span> Warden of Ash <span class="ai-tag">AI OPPONENT</span>`));
  foeRow.appendChild(flameMeter(state.ai, 'Warden flame', state.lastHit?.side === 'ai'));
  const foeHand = el('div', 'foe-hand');
  for (let i = 0; i < state.ai.hand.length; i += 1) foeHand.appendChild(buildCardBack());
  foeHand.appendChild(el('span', 'hand-count', `${state.ai.hand.length} cards in hand · ${state.ai.deck.length} left in deck`));
  foeRow.appendChild(foeHand);
  table.appendChild(foeRow);

  const mid = el('div', 'mid-row');
  const log = el('div', 'log', state.log[state.log.length - 1] || 'Your lantern burns. Play a card.');
  mid.appendChild(log);
  for (const side of ['player', 'ai']) {
    const last = state.lastPlayed[side];
    const chip = el('div', 'last-played',
      last ? `${side === 'player' ? 'You' : 'Warden'}: ${suitSvg(last.suit, 15)} ${last.name}` : `${side === 'player' ? 'You' : 'Warden'}: —`);
    mid.appendChild(chip);
  }
  const banner = el('div', 'banner', state.banner || '');
  banner.classList.toggle('show', Boolean(state.banner));
  mid.appendChild(banner);
  const round = el('div', 'round', `Round ${state.round} · ${state.turn === 'player' ? 'YOUR TURN' : 'WARDEN THINKING…'}`);
  mid.appendChild(round);
  const endBtn = el('button', 'end-turn', 'END TURN ⏎');
  endBtn.id = 'end-turn';
  endBtn.disabled = state.turn !== 'player' || state.over;
  mid.appendChild(endBtn);
  table.appendChild(mid);

  const meRow = el('section', 'row me-row');
  meRow.appendChild(el('div', 'fighter-name', `<span class="lantern-mark">✦</span> You — Keeper of the Last Lantern`));
  meRow.appendChild(flameMeter(state.player, 'Your flame', state.lastHit?.side === 'player'));
  const energy = el('div', 'energy', `Energy ${'●'.repeat(state.player.energy)}${'○'.repeat(Math.max(0, 3 - state.player.energy))} · ${state.player.energy}/3`);
  meRow.appendChild(energy);
  const hand = el('div', 'hand');
  state.player.hand.forEach((card, index) => {
    const cardEl = buildCardEl(card, index);
    if (state.turn !== 'player' || state.over || card.cost > state.player.energy) {
      cardEl.classList.add('unplayable');
    }
    hand.appendChild(cardEl);
  });
  if (state.player.hand.length === 0) {
    hand.appendChild(el('div', 'hand-empty', 'No cards in hand — end your turn to draw.'));
  }
  meRow.appendChild(hand);
  const deckLine = el('div', 'deck-line', `Deck ${state.player.deck.length} · Discard ${state.player.discard.length} · Suits played this turn: ${state.playedSuits.map((s) => SUITS[s].name).join(', ') || 'none yet — play two of a suit for Resonance!'}`);
  meRow.appendChild(deckLine);
  table.appendChild(meRow);

  root.appendChild(table);
  return { endBtn };
}

export function showScreen(name) {
  for (const id of ['title-screen', 'end-screen', 'howto-panel']) {
    const node = document.getElementById(id);
    if (node) node.classList.toggle('hidden', id !== name);
  }
}

export function showEndScreen(won, rounds) {
  const node = document.getElementById('end-screen');
  node.classList.remove('hidden');
  node.querySelector('.end-title').textContent = won ? 'THE LANTERN HOLDS' : 'THE LANTERN GUTTERS OUT';
  node.querySelector('.end-sub').textContent = won
    ? `You beat the Warden of Ash in ${rounds} rounds. Your flame still burns.`
    : `The Warden of Ash takes your flame after ${rounds} rounds. Light it again.`;
  node.classList.toggle('won', won);
  node.classList.toggle('lost', !won);
}
