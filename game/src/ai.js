// ai.js — Captain Brine: readable, counterable, and fond of setting the tide.
import { compareCards, trumpSuit } from './rules.js';

// How much Brine values holding this card for later tricks.
function keepValue(card, tideIndex) {
  let v = card.value * 0.55;
  if (card.kind === 'surge') v += 4.2;
  if (card.kind === 'anchor') v += 3.6;
  if (card.suit === trumpSuit(tideIndex)) v += 2.4;
  // Low cards are tide levers; Brine keeps one in reserve.
  v += card.pips * 0.8;
  return v;
}

// Value of the tide landing on a given index for Brine's remaining hand.
function tideOutlook(hand, tideIndex) {
  const trump = trumpSuit(tideIndex);
  let score = 0;
  for (const c of hand) {
    if (c.suit === trump) score += 1 + c.value * 0.22;
    if (c.kind === 'surge') score += 0.7;
  }
  return score;
}

// Choose Brine's card. `ledCard` is the player's card when Brine responds,
// or null when Brine leads. Deterministic given the same state + rng jitter.
export function chooseFoeCard(hand, tideIndex, ledCard, rng, trickNo) {
  let best = null;
  let bestScore = -Infinity;
  for (const card of hand) {
    const rest = hand.filter((c) => c !== card);
    let score = -keepValue(card, tideIndex) + rng() * 0.9;
    if (ledCard) {
      const cmp = compareCards(card, ledCard, tideIndex);
      const pot = card.value + ledCard.value;
      if (cmp > 0) {
        // Winning is good; winning cheap is better; winning into a tide
        // that favours the rest of the hand is best of all.
        score += pot * 1.15 + tideOutlook(rest, tideIndex + (card.kind === 'anchor' ? 0 : card.pips)) * 0.85;
        if (card.kind === 'surge' && ledCard.value <= 4) score -= 3.5; // don't waste a Surge on scraps
        if (card.kind === 'anchor' && ledCard.value <= 5) score -= 2.2;
      } else {
        // Losing: shed the least useful card, but a high-pip loser still
        // drags the tide only if it wins — so prefer feeding points cheaply.
        score -= ledCard.value * 0.35;
        if (card.pips === 2) score -= 1.1; // keep tide levers
      }
    } else {
      // Leading: probe with mid cards early, set the tide late.
      score += card.value * (trickNo >= 7 ? 0.75 : 0.32);
      score += tideOutlook(rest, tideIndex + (card.kind === 'anchor' ? 0 : card.pips)) * 0.7;
      if (card.kind === 'surge' || card.kind === 'anchor') score -= 2.6; // specials answer, rarely open
      if (card.suit === trumpSuit(tideIndex) && card.value >= 7) score += 1.6; // slam a big trump
    }
    if (score > bestScore) { bestScore = score; best = card; }
  }
  return best;
}

const TAUNTS_LEAD = [
  'Brine leads, grinning through the spray.',
  '“Mind the current, challenger.”',
  'Brine slaps a card down like a wet flag.',
];
const TAUNTS_WIN = [
  '“The tide answers to me.”',
  'Brine banks the trick and hums.',
  '“That current had my name on it.”',
];
const TAUNTS_LOSE = [
  'Brine scowls at the water. “Lucky swell.”',
  '“Hmph. The harbour shifts.”',
  'Brine wrings out his beard, annoyed.',
];
export function taunt(kind, rng) {
  const list = kind === 'lead' ? TAUNTS_LEAD : kind === 'win' ? TAUNTS_WIN : TAUNTS_LOSE;
  return list[Math.floor(rng() * list.length)];
}
