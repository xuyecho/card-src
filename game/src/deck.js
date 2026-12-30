// The card pool of Emberfall: Duel of the Last Lantern.
// Four suits, each told apart by colour AND shape, never by text alone:
//   Ember  - red    - triangle   (burn: raw damage)
//   Tide   - blue   - droplet    (mend: healing and walls)
//   Gale   - green  - spiral     (flow: damage that also draws)
//   Stone  - gold   - square     (weight: the biggest hits and blocks)
// A card is one plain object: id, name, suit, cost, and the numbers it does.
// draw means "draw that many cards after playing this one".
export const SUITS = {
  ember: { name: 'Ember', color: '#e5484d', dark: '#8f1d22', glyph: 'triangle' },
  tide: { name: 'Tide', color: '#3b82f6', dark: '#174a94', glyph: 'droplet' },
  gale: { name: 'Gale', color: '#2fbf71', dark: '#14663a', glyph: 'spiral' },
  stone: { name: 'Stone', color: '#e0a92e', dark: '#7a5a10', glyph: 'square' },
};

export const CARD_DEFS = [
  { id: 'flame-lash', name: 'Flame Lash', suit: 'ember', cost: 1, damage: 3, block: 0, heal: 0, draw: 0, text: 'Deal 3 damage.' },
  { id: 'cinder-burst', name: 'Cinder Burst', suit: 'ember', cost: 2, damage: 5, block: 0, heal: 0, draw: 0, text: 'Deal 5 damage.' },
  { id: 'ember-ward', name: 'Ember Ward', suit: 'ember', cost: 1, damage: 0, block: 4, heal: 0, draw: 0, text: 'Gain 4 block.' },
  { id: 'wave-crash', name: 'Wave Crash', suit: 'tide', cost: 2, damage: 4, block: 0, heal: 0, draw: 0, text: 'Deal 4 damage.' },
  { id: 'healing-rain', name: 'Healing Rain', suit: 'tide', cost: 2, damage: 0, block: 0, heal: 4, draw: 0, text: 'Restore 4 lantern flame.' },
  { id: 'tide-wall', name: 'Tide Wall', suit: 'tide', cost: 1, damage: 0, block: 5, heal: 0, draw: 0, text: 'Gain 5 block.' },
  { id: 'swift-cut', name: 'Swift Cut', suit: 'gale', cost: 1, damage: 2, block: 0, heal: 0, draw: 1, text: 'Deal 2 damage. Draw 1.' },
  { id: 'gale-rush', name: 'Gale Rush', suit: 'gale', cost: 2, damage: 3, block: 0, heal: 0, draw: 1, text: 'Deal 3 damage. Draw 1.' },
  { id: 'wind-veil', name: 'Wind Veil', suit: 'gale', cost: 1, damage: 0, block: 3, heal: 0, draw: 1, text: 'Gain 3 block. Draw 1.' },
  { id: 'rock-slam', name: 'Rock Slam', suit: 'stone', cost: 2, damage: 6, block: 0, heal: 0, draw: 0, text: 'Deal 6 damage.' },
  { id: 'stone-skin', name: 'Stone Skin', suit: 'stone', cost: 1, damage: 0, block: 6, heal: 0, draw: 0, text: 'Gain 6 block.' },
  { id: 'quake', name: 'Quake', suit: 'stone', cost: 3, damage: 8, block: 0, heal: 0, draw: 0, text: 'Deal 8 damage.' },
];

export const STARTING_FLAME = 20;
export const HAND_SIZE = 3;
export const MAX_HAND = 7;
export const ENERGY_PER_TURN = 3;
export const RESONANCE_DAMAGE = 2;
export const RESONANCE_BLOCK = 3;
export const RESONANCE_HEAL = 2;

// Two copies of every card make a 24-card deck; both duelists draw from the
// same pool so the match is decided by play, not by a luckier list.
export function buildDeck() {
  const deck = [];
  for (const def of CARD_DEFS) {
    deck.push({ ...def, uid: `${def.id}-a` });
    deck.push({ ...def, uid: `${def.id}-b` });
  }
  return deck;
}

export function cardById(id) {
  return CARD_DEFS.find((def) => def.id === id) || null;
}
