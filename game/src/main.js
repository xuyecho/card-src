// Emberfall: Duel of the Last Lantern — browser wiring.
// Owns the screen, the clicks and keys, the Warden's animated turns and the
// ?shot= / ?autoplay= modes. The rules live in game.js, the chooser in ai.js,
// the drawing in render.js, the sounds in audio.js.
import {
  blockSound, damageSound, drawSound, healSound, isMuted, loseSound,
  playCardSound, setMuted, turnSound, unlockAudio, winSound,
} from './audio.js';
import { planTurn, playTurn } from './ai.js';
import { createGameFromUrl, endTurn, playCard, startDuel } from './game.js';
import { renderTable, showEndScreen, showScreen } from './render.js';
import { autoplayPlayerTurn, stageShot } from './shots.js';

const root = document.getElementById('table-root');
const statusLine = document.getElementById('status');
const errorBox = document.getElementById('errors');
const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const autoplay = params.get('autoplay') === '1';

// Any page error is written into the DOM so a headless run can see it.
window.addEventListener('error', (event) => {
  errorBox.textContent += `ERROR: ${event.message}\n`;
});
window.addEventListener('unhandledrejection', (event) => {
  errorBox.textContent += `REJECTION: ${event.reason}\n`;
});

let state = createGameFromUrl(window.location.search);
let aiTimer = null;

function announce(text) {
  statusLine.textContent = text;
}

function render() {
  const { endBtn } = renderTable(state, root);
  endBtn.addEventListener('click', onEndTurn);
  root.querySelectorAll('.card').forEach((cardEl) => {
    cardEl.addEventListener('click', () => onPlayCard(cardEl.dataset.uid));
    cardEl.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        onPlayCard(cardEl.dataset.uid);
      }
    });
  });
  if (state.over) {
    showEndScreen(state.winner === 'player', state.round);
    if (state.winner === 'player') winSound();
    else loseSound();
  }
  announce(state.log[state.log.length - 1] || '');
}

function onPlayCard(uid) {
  if (state.over || state.turn !== 'player' || state.screen !== 'play') return;
  const event = playCard(state, 'player', uid);
  if (!event) return;
  unlockAudio();
  playCardSound();
  if (event.damage > 0) damageSound();
  if (event.block > 0) blockSound();
  if (event.heal > 0) healSound();
  if (event.card.draw > 0) drawSound();
  render();
}

function onEndTurn() {
  if (state.over || state.turn !== 'player') return;
  unlockAudio();
  turnSound();
  endTurn(state);
  render();
  runWardenTurn();
}

// The Warden plays its cards one at a time, with a beat between them so the
// player can read what it is doing, then hands the turn back. The plan is
// made up front (planTurn never mutates the state); each tick applies the
// next planned card for real.
function runWardenTurn() {
  if (state.over || state.turn !== 'ai') return;
  const foe = state.ai;
  const queue = planTurn(foe.hand, foe.energy, foe, state.player);
  let step = 0;
  const tick = () => {
    if (state.over) {
      render();
      return;
    }
    if (step < queue.length) {
      const event = playCard(state, 'ai', queue[step].uid);
      step += 1;
      if (event) {
        if (event.damage > 0) damageSound();
        if (event.block > 0) blockSound();
        if (event.heal > 0) healSound();
      }
      render();
      aiTimer = window.setTimeout(tick, 650);
      return;
    }
    endTurn(state);
    turnSound();
    render();
    if (autoplay) window.setTimeout(runAutoplayTurn, 500);
  };
  aiTimer = window.setTimeout(tick, 500);
}

// ?autoplay=1: the player side is driven by the same chooser, so a headless
// run can watch a whole duel finish on its own.
function runAutoplayTurn() {
  if (state.over || state.turn !== 'player') return;
  autoplayPlayerTurn(state);
  render();
  if (state.over) {
    finishAutoplay();
    return;
  }
  onEndTurn();
}

function finishAutoplay() {
  const result = document.getElementById('autoplay-result');
  result.textContent = `AUTOPLAY DONE winner=${state.winner} rounds=${state.round} player=${state.player.flame} ai=${state.ai.flame}`;
  document.title = `autoplay-done-${state.winner}`;
}

function bindChrome() {
  document.getElementById('start-btn').addEventListener('click', () => {
    unlockAudio();
    turnSound();
    startDuel(state);
    showScreen('');
    render();
    if (autoplay) window.setTimeout(runAutoplayTurn, 500);
  });
  document.getElementById('again-btn').addEventListener('click', () => {
    unlockAudio();
    window.clearTimeout(aiTimer);
    state = createGameFromUrl(window.location.search);
    startDuel(state);
    showScreen('');
    render();
    if (autoplay) window.setTimeout(runAutoplayTurn, 500);
  });
  document.getElementById('howto-btn').addEventListener('click', () => {
    showScreen('howto-panel');
  });
  document.getElementById('howto-close').addEventListener('click', () => {
    showScreen(state.screen === 'title' ? 'title-screen' : '');
  });
  document.getElementById('sound-btn').addEventListener('click', (event) => {
    setMuted(!isMuted());
    event.currentTarget.textContent = isMuted() ? 'Sound: Off (M)' : 'Sound: On (M)';
  });
  document.getElementById('title-sound-btn').addEventListener('click', (event) => {
    setMuted(!isMuted());
    event.currentTarget.textContent = isMuted() ? 'Sound: Off' : 'Sound: On';
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'm' || event.key === 'M') {
      setMuted(!isMuted());
      const btn = document.getElementById('sound-btn');
      if (btn) btn.textContent = isMuted() ? 'Sound: Off (M)' : 'Sound: On (M)';
      return;
    }
    if (state.screen !== 'play' || state.turn !== 'player' || state.over) return;
    if (event.key === 'Enter' && document.activeElement === document.body) {
      onEndTurn();
      return;
    }
    const number = Number.parseInt(event.key, 10);
    if (number >= 1 && number <= state.player.hand.length) {
      onPlayCard(state.player.hand[number - 1].uid);
    }
  });
}

// Screenshot modes: stage a real duel synchronously, draw it, and mark the
// page ready so the screenshot tool knows the frame is final.
if (shotName) {
  const staged = stageShot(shotName, state.seed);
  state = staged.state;
  showScreen(staged.screen === 'title' ? 'title-screen' : '');
  render();
  if (staged.screen === 'win' || staged.screen === 'loss') {
    showEndScreen(staged.winner === 'player', staged.rounds);
  }
  document.title = `shot-ready-${shotName}`;
  window.__shot = staged;
} else {
  bindChrome();
  showScreen('title-screen');
  renderTable(state, root);
  if (autoplay) {
    // Headless autoplay starts the duel itself: no click is coming.
    window.setTimeout(() => {
      document.getElementById('start-btn').click();
    }, 300);
  }
}

window.__emberfall = { getState: () => state, newDuel: () => { state = createGameFromUrl(window.location.search); startDuel(state); render(); } };
