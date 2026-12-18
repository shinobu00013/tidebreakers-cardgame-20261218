// rules.js — pure trick resolution. No DOM here, so the logic is unit-testable.
import { SUITS } from './deck.js';

export const TRICKS_PER_MATCH = 9;
export const HAND_SIZE = 5;

// The tide is a position on a 3-suit wheel. tideIndex names the trump suit.
export function trumpSuit(tideIndex) {
  return SUITS[((tideIndex % 3) + 3) % 3].id;
}

// Strength class of a card under the current trump:
//   anchor 4 (cannot be trumped) > surge 3 (wild trump) > trump suit 2 > plain 1
export function cardClass(card, tideIndex) {
  if (card.kind === 'anchor') return 4;
  if (card.kind === 'surge') return 3;
  if (card.suit === trumpSuit(tideIndex)) return 2;
  return 1;
}

// Compare two played cards. Returns 1 if a wins, -1 if b wins, 0 on a dead tie
// (same class, same value — the leader holds the trick, handled by caller).
export function compareCards(a, b, tideIndex) {
  const ca = cardClass(a, tideIndex);
  const cb = cardClass(b, tideIndex);
  if (ca !== cb) return ca > cb ? 1 : -1;
  if (a.value !== b.value) return a.value > b.value ? 1 : -1;
  return 0;
}

// Resolve a full trick. leader: 'you' | 'foe'. Returns winner, points banked
// (both card values), and the tide shift the winning card causes.
export function resolveTrick(youCard, foeCard, tideIndex, leader) {
  const cmp = compareCards(youCard, foeCard, tideIndex);
  let winner;
  if (cmp > 0) winner = 'you';
  else if (cmp < 0) winner = 'foe';
  else winner = leader; // dead tie: leader holds
  const winCard = winner === 'you' ? youCard : foeCard;
  // An Anchor freezes the tide solid; anything else rotates by its pips.
  const tideShift = winCard.kind === 'anchor' ? 0 : winCard.pips;
  return {
    winner,
    points: youCard.value + foeCard.value,
    tideShift,
    tied: cmp === 0,
  };
}

export function explainTrick(youCard, foeCard, tideIndex, result) {
  const trump = trumpSuit(tideIndex).toUpperCase();
  if (result.tied) return `Dead tie — the leader holds the trick.`;
  const winCard = result.winner === 'you' ? youCard : foeCard;
  const loseCard = result.winner === 'you' ? foeCard : youCard;
  if (winCard.kind === 'anchor') return `⚓ Anchor cannot be trumped. The tide freezes.`;
  if (winCard.kind === 'surge') return `✦ Surge rides the ${trump} tide as wild trump.`;
  if (cardClass(winCard, tideIndex) > cardClass(loseCard, tideIndex)) {
    return `${trump} is trump — it swamps the plain card.`;
  }
  return `Higher value takes it, ${winCard.value} over ${loseCard.value}.`;
}
