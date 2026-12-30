// Seeded random numbers for Emberfall: every shuffle and draw in the game
// comes from one of these streams, so the same seed always deals the same
// hands. Nothing in the game logic ever calls Math.random or Date.now.
export function makeRng(seed) {
  let state = (seed >>> 0) || 1;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Fisher-Yates shuffle driven by a seeded stream; returns the array it got.
export function shuffleDeck(deck, rng) {
  for (let i = deck.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const held = deck[i];
    deck[i] = deck[j];
    deck[j] = held;
  }
  return deck;
}

// Read ?seed= from the page URL; any missing or unparsable value falls back
// to a fixed default so a plain open is deterministic too.
export function seedFromUrl(search) {
  const params = new URLSearchParams(search || '');
  const raw = params.get('seed');
  const parsed = raw === null ? NaN : Number.parseInt(raw, 10);
  return Number.isFinite(parsed) ? parsed >>> 0 : 20261123;
}
