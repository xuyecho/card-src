// The Warden's brain: a readable, beatable chooser, not a black box.
// It scores every playable card in its hand, plays the best one, then scores
// again, until it runs out of energy or cards worth playing.
//   - Aggressive when your flame is low (it smells the win and presses).
//   - Defensive when its own flame is low (it walls up and mends).
//   - It chases Resonance: a card whose suit it already played this turn
//     scores higher, so you can see a combo coming and block for it.
import { RESONANCE_BLOCK, RESONANCE_DAMAGE, RESONANCE_HEAL } from './deck.js';

// How much one point of each effect is worth, before the mood adjusts it.
const BASE_WEIGHT = { damage: 1.0, block: 0.8, heal: 0.9, draw: 1.3 };

function resonanceBonus(card) {
  if (card.damage > 0) return RESONANCE_DAMAGE * BASE_WEIGHT.damage;
  if (card.block > 0) return RESONANCE_BLOCK * BASE_WEIGHT.block;
  if (card.heal > 0) return RESONANCE_HEAL * BASE_WEIGHT.heal;
  return 0;
}

// Score one card for the side playing it. `me` and `foe` are fighter states
// ({ flame, block, maxFlame }); `playedSuits` holds the suits already played
// this turn, so a matching suit earns its resonance bonus.
export function scoreCard(card, me, foe, playedSuits) {
  const weight = { ...BASE_WEIGHT };
  if (foe.flame <= 7) weight.damage *= 1.6;
  if (me.flame <= 7) {
    weight.block *= 1.6;
    weight.heal *= 1.6;
  }
  if (me.flame >= me.maxFlame) weight.heal = 0;
  let value = card.damage * weight.damage + card.block * weight.block
    + card.heal * weight.heal + card.draw * weight.draw;
  if (playedSuits.includes(card.suit)) value += resonanceBonus(card);
  // A card that spends all its energy on nothing is never worth playing.
  if (value <= 0) return -1;
  return value / card.cost;
}

// Pick the best playable card from `hand`, or null when nothing is worth it.
// Pure function of the state: same hand, same pick, every time.
export function chooseCard(hand, energy, me, foe, playedSuits) {
  let best = null;
  let bestScore = 0;
  for (const card of hand) {
    if (card.cost > energy) continue;
    const score = scoreCard(card, me, foe, playedSuits);
    if (score > bestScore) {
      bestScore = score;
      best = card;
    }
  }
  return best;
}

// Plan a whole turn without touching the state: walk the hand with a local
// copy and a local energy counter, picking the best card each time, so the
// same card is never picked twice. The live game animates the plan one card
// at a time; the autopilot and the screenshots apply it at once.
export function planTurn(hand, energy, me, foe) {
  const planned = [];
  const playedSuits = [];
  const remaining = [...hand];
  let left = energy;
  for (;;) {
    const card = chooseCard(remaining, left, me, foe, playedSuits);
    if (card === null) break;
    planned.push(card);
    playedSuits.push(card.suit);
    remaining.splice(remaining.indexOf(card), 1);
    left -= card.cost;
  }
  return planned;
}

// Play a whole turn for one side, calling `play(card)` for each choice, until
// no card is worth playing or the energy runs out. Returns the cards played.
export function playTurn(hand, energy, me, foe, play) {
  const planned = planTurn(hand, energy, me, foe);
  for (const card of planned) play(card);
  return planned;
}
