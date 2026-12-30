// Screenshot staging for Emberfall: each named scene is a real duel played
// forward from a fresh seeded game by the same chooser the Warden uses, so
// every screenshot is a frame of a genuine game, never a mock-up.
//   title — fresh duel, title screen over the table
//   play  — six turns in, mid-duel, both hands visible
//   win   — the player beats the Warden (full-strength play)
//   loss  — the player passes every turn, so the Warden wins
// A scene also reports how many rounds it took and who won, for the playtest
// script to check.
import { chooseCard, playTurn } from './ai.js';
import { createGame, endTurn, playCard, startDuel } from './game.js';

const MAX_ROUNDS = 120;

// One full player turn driven by the chooser, then the Warden answers.
function playOneRound(state) {
  const me = state.player;
  playTurn(me.hand, me.energy, me, state.ai, (card) => playCard(state, 'player', card.uid));
  if (state.over) return;
  endTurn(state);
  const foe = state.ai;
  playTurn(foe.hand, foe.energy, foe, state.player, (card) => playCard(state, 'ai', card.uid));
  if (state.over) return;
  endTurn(state);
}

// A passive player: draws, then ends the turn without playing anything.
function idleOneRound(state) {
  if (state.over) return;
  endTurn(state);
  const foe = state.ai;
  playTurn(foe.hand, foe.energy, foe, state.player, (card) => playCard(state, 'ai', card.uid));
  if (state.over) return;
  endTurn(state);
}

export function stageShot(name, seed) {
  if (name === 'title') {
    // The title scene shows the table before any duel begins: fresh flames,
    // empty hands, the title panel over it.
    const fresh = createGame(seed);
    fresh.screen = 'title';
    return { state: fresh, screen: 'title', rounds: 0, winner: null };
  }
  const state = createGame(seed);
  startDuel(state);
  if (name === 'play') {
    for (let i = 0; i < 3 && !state.over; i += 1) playOneRound(state);
    state.banner = '';
    return { state, screen: 'play', rounds: state.round, winner: state.winner };
  }
  if (name === 'win') {
    let rounds = 0;
    while (!state.over && rounds < MAX_ROUNDS) {
      playOneRound(state);
      rounds += 1;
    }
    return { state, screen: state.over ? state.screen : 'play', rounds, winner: state.winner };
  }
  // loss
  let rounds = 0;
  while (!state.over && rounds < MAX_ROUNDS) {
    idleOneRound(state);
    rounds += 1;
  }
  return { state, screen: state.over ? state.screen : 'play', rounds, winner: state.winner };
}

// Drive one live player turn with the same chooser, for ?autoplay=1: pick
// the best card, play it, repeat, then end the turn. Returns true when the
// turn is finished (no card worth playing).
export function autoplayPlayerTurn(state) {
  const me = state.player;
  let played = false;
  for (;;) {
    const card = chooseCard(me.hand, me.energy, me, state.ai, state.playedSuits);
    if (card === null) break;
    playCard(state, 'player', card.uid);
    played = true;
    if (state.over) break;
  }
  return played;
}
