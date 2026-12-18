// deck.js — the Tidebreakers deck: three tide suits plus two tide-breaking specials.
export const SUITS = [
  { id: 'stone', name: 'STONE', glyph: '⬟', cls: 'stone' },
  { id: 'reef',  name: 'REEF',  glyph: '≈', cls: 'reef' },
  { id: 'ember', name: 'EMBER', glyph: '▲', cls: 'ember' },
];
export const suitById = (id) => SUITS.find((s) => s.id === id);

// Tide pips: how far the tide rotates when this card wins a trick.
// Low cards carry the current; high cards are nearly still water. That tension
// is the game: dump a low card to steal trump for your hand, or slam a high
// card and leave the tide where it is.
export function tidePipsFor(value) {
  if (value <= 3) return 2;
  if (value <= 6) return 1;
  return 0;
}

let nextId = 1;
export function buildDeck(rng) {
  const deck = [];
  for (const suit of SUITS) {
    for (let value = 1; value <= 9; value++) {
      deck.push({
        id: nextId++, kind: 'suit', suit: suit.id, value,
        pips: tidePipsFor(value),
        name: `${suit.name} ${value}`,
      });
    }
  }
  for (let i = 0; i < 3; i++) {
    deck.push({ id: nextId++, kind: 'surge', suit: 'surge', value: 5, pips: 1, name: 'SURGE' });
    deck.push({ id: nextId++, kind: 'anchor', suit: 'anchor', value: 6, pips: 0, name: 'ANCHOR' });
  }
  // Fisher–Yates with the seeded rng so screenshot seeds are reproducible.
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export function cardGlyph(card) {
  if (card.kind === 'surge') return '✦';
  if (card.kind === 'anchor') return '⚓';
  return suitById(card.suit).glyph;
}

export function cardSuitName(card) {
  if (card.kind === 'surge') return 'SURGE';
  if (card.kind === 'anchor') return 'ANCHOR';
  return suitById(card.suit).name;
}
