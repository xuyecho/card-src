// Pure rules of Emberfall: Duel of the Last Lantern. No DOM, no audio, no
// timers here — the same functions drive the live game, the autopilot and
// the screenshot staging, so a staged frame is a real game state.
// A duel: two fighters, 20 lantern flame each. Each turn a fighter draws 3
// cards and gets 3 energy. Cards cost energy and deal damage, grant block or
// heal. Block soaks damage, then fades when the fighter's next turn starts.
// Resonance: the second card of a suit played in one turn is stronger
// (+2 damage, or +3 block, or +2 heal when the card has none of the first).
import { makeRng, seedFromUrl, shuffleDeck } from './rng.js';
import {
  buildDeck, ENERGY_PER_TURN, HAND_SIZE, MAX_HAND,
  RESONANCE_BLOCK, RESONANCE_DAMAGE, RESONANCE_HEAL, STARTING_FLAME,
} from './deck.js';

export function createFighter(rng) {
  return {
    flame: STARTING_FLAME,
    maxFlame: STARTING_FLAME,
    block: 0,
    energy: 0,
    deck: shuffleDeck(buildDeck(), rng),
    discard: [],
    hand: [],
  };
}

export function createGame(seed) {
  const rng = makeRng(seed);
  const state = {
    seed,
    rng,
    screen: 'title',
    turn: 'player',
    round: 1,
    over: false,
    winner: null,
    playedSuits: [],
    lastPlayed: { player: null, ai: null },
    lastHit: null,
    log: ['The Warden of Ash guards the last lantern. Your move.'],
    banner: '',
    player: createFighter(rng),
    ai: createFighter(rng),
  };
  return state;
}

export function createGameFromUrl(search) {
  return createGame(seedFromUrl(search));
}

export function fighterOf(state, side) {
  return side === 'player' ? state.player : state.ai;
}

export function drawCards(state, side, count) {
  const fighter = fighterOf(state, side);
  for (let i = 0; i < count; i += 1) {
    if (fighter.deck.length === 0) {
      if (fighter.discard.length === 0) return;
      fighter.deck = shuffleDeck(fighter.discard, state.rng);
      fighter.discard = [];
    }
    if (fighter.hand.length >= MAX_HAND) return;
    fighter.hand.push(fighter.deck.pop());
  }
}

// Begin a fighter's turn: block fades, energy refills, 3 cards drawn.
export function startTurn(state, side) {
  const fighter = fighterOf(state, side);
  fighter.block = 0;
  fighter.energy = ENERGY_PER_TURN;
  state.playedSuits = [];
  drawCards(state, side, HAND_SIZE);
  state.turn = side;
}

// Apply one card. Returns null when the card cannot be played, else an
// event record the UI turns into sounds and banners.
export function playCard(state, side, uid) {
  const me = fighterOf(state, side);
  const foe = fighterOf(state, side === 'player' ? 'ai' : 'player');
  const index = me.hand.findIndex((card) => card.uid === uid);
  if (index === -1) return null;
  const card = me.hand[index];
  if (card.cost > me.energy) return null;

  const resonance = state.playedSuits.includes(card.suit);
  let damage = card.damage;
  let block = card.block;
  let heal = card.heal;
  if (resonance) {
    if (damage > 0) damage += RESONANCE_DAMAGE;
    else if (block > 0) block += RESONANCE_BLOCK;
    else if (heal > 0) heal += RESONANCE_HEAL;
  }

  me.hand.splice(index, 1);
  me.discard.push(card);
  me.energy -= card.cost;
  state.playedSuits.push(card.suit);
  state.lastPlayed[side] = { name: card.name, suit: card.suit, damage, block, heal };

  let dealt = 0;
  if (damage > 0) {
    dealt = Math.max(0, damage - foe.block);
    foe.block = Math.max(0, foe.block - damage);
    foe.flame = Math.max(0, foe.flame - dealt);
    if (dealt > 0) state.lastHit = { side: side === 'player' ? 'ai' : 'player', amount: dealt };
  }
  if (block > 0) me.block += block;
  if (heal > 0) me.flame = Math.min(me.maxFlame, me.flame + heal);
  if (card.draw > 0) drawCards(state, side, card.draw);

  const who = side === 'player' ? 'You' : 'Warden';
  const bits = [];
  if (damage > 0) bits.push(`deal ${damage} damage${dealt < damage ? ` (${dealt} through block)` : ''}`);
  if (block > 0) bits.push(`gain ${block} block`);
  if (heal > 0) bits.push(`restore ${heal} flame`);
  if (card.draw > 0) bits.push('draw 1');
  state.log.push(`${who} play${side === 'player' ? '' : 's'} ${card.name} — ${bits.join(', ')}.`);
  if (resonance) {
    state.banner = `RESONANCE! ${card.name} burns brighter — same suit twice!`;
    state.log.push(`Resonance! A second ${card.suit} card this turn.`);
  } else {
    state.banner = '';
  }

  if (foe.flame <= 0 || me.flame <= 0) {
    state.over = true;
    state.winner = foe.flame <= 0 ? side : (side === 'player' ? 'ai' : 'player');
    state.screen = state.winner === 'player' ? 'win' : 'loss';
    state.log.push(state.winner === 'player'
      ? 'The Warden’s lantern gutters out. You win!'
      : 'Your lantern gutters out. The Warden wins.');
  }
  return { card, resonance, damage, block, heal, dealt };
}

// End the current side's turn and start the other's. Returns the next side.
export function endTurn(state) {
  if (state.over) return state.turn;
  if (state.turn === 'player') {
    startTurn(state, 'ai');
    return 'ai';
  }
  state.round += 1;
  startTurn(state, 'player');
  return 'player';
}

export function startDuel(state) {
  state.screen = 'play';
  state.round = 1;
  state.over = false;
  state.winner = null;
  startTurn(state, 'player');
  state.log.push('Duel begins — draw 3, spend 3 energy, end your turn.');
}
