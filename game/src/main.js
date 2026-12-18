// main.js — match flow: deal, lead/respond, resolve, shift the tide, repeat.
import { buildDeck } from './deck.js';
import { resolveTrick, explainTrick, trumpSuit, TRICKS_PER_MATCH, HAND_SIZE } from './rules.js';
import { chooseFoeCard, taunt } from './ai.js';
import { sfx, setMuted, isMuted } from './audio.js';
import {
  renderHands, renderHud, showPlayed, clearSlots, setPrompt,
  showBanner, hideBanner, logLine, showScreen,
} from './render.js';

// Seeded rng (mulberry32) so ?seed= screenshots and tests are reproducible.
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || Math.floor(Math.random() * 1e9));
let rng = mulberry32(seed);

let state = null;
let busy = false;

function newMatch() {
  rng = mulberry32(seed + Math.floor(Math.random() * 100000));
  const deck = buildDeck(rng);
  state = {
    deck,
    youHand: deck.splice(0, HAND_SIZE),
    foeHand: deck.splice(0, HAND_SIZE),
    youScore: 0, foeScore: 0,
    tideIndex: 1, // Reef trump to open: the harbour's home water
    trickNo: 1,
    leader: 'you',
    selectedId: null,
    awaitingYou: false,
    ledCard: null,      // foe's card when foe leads and you must answer
    tricksWon: { you: 0, foe: 0 },
    suddenDeath: false,
    over: false,
  };
  busy = false;
  document.getElementById('log').innerHTML = '';
  clearSlots();
  hideBanner();
  logLine('⚓ The duel begins. Reef is trump — for now.');
  showScreen('table');
  refresh();
  startTrick();
}

function refresh() {
  renderHud(state);
  renderHands(state, pickCard);
  document.getElementById('btn-play').disabled = !(state.awaitingYou && state.selectedId);
}

function startTrick() {
  if (state.over) return;
  clearSlots();
  hideBanner();
  state.ledCard = null;
  state.selectedId = null;
  // Simultaneous reveal: both captains commit in secret, then flip together.
  // (Playtesting showed a responding player wins ~5:1 — secret commit is the
  // fair, tense core: read Brine's hand size, trump and tide, then gamble.)
  state.awaitingYou = true;
  refresh();
  const tieNote = state.leader === 'you' ? 'You hold ties this trick.' : 'Brine holds ties this trick.';
  setPrompt(`Trump is ${trumpSuit(state.tideIndex).toUpperCase()}. Commit a card in secret — ${tieNote}`);
}

function pickCard(id) {
  if (!state.awaitingYou || busy) return;
  state.selectedId = state.selectedId === id ? null : id;
  sfx.pick();
  refresh();
  // Double-click feel: picking the same card again plays it.
  if (state.selectedId === null && state._lastPick === id) playSelected();
  state._lastPick = id;
}

function takeFrom(hand, card) {
  const i = hand.indexOf(card);
  if (i >= 0) hand.splice(i, 1);
}

function foeCommits() {
  // Brine commits without seeing your card — same information you had.
  const card = chooseFoeCard(state.foeHand, state.tideIndex, null, rng, state.trickNo);
  takeFrom(state.foeHand, card);
  return card;
}

function playSelected() {
  if (!state.awaitingYou || busy || !state.selectedId) return;
  const card = state.youHand.find((c) => c.id === state.selectedId);
  if (!card) return;
  busy = true;
  state.awaitingYou = false;
  takeFrom(state.youHand, card);
  state.selectedId = null;
  showPlayed('slot-you', card, state.tideIndex, 'from-bottom');
  sfx.play();
  refresh();

  setPrompt('Both cards committed… flipping!');
  setTimeout(() => {
    const foeCard = foeCommits();
    showPlayed('slot-foe', foeCard, state.tideIndex, 'from-top');
    sfx.foePlay();
    logLine(taunt('lead', rng));
    refresh();
    setTimeout(() => resolve(card, foeCard), 700);
  }, 650);
}

function resolve(youCard, foeCard) {
  const result = resolveTrick(youCard, foeCard, state.tideIndex, state.leader);
  const youWon = result.winner === 'you';
  if (youWon) { state.youScore += result.points; state.tricksWon.you++; }
  else { state.foeScore += result.points; state.tricksWon.foe++; }

  document.querySelector('#slot-you .card')?.classList.toggle('trick-winner', youWon);
  document.querySelector('#slot-foe .card')?.classList.toggle('trick-winner', !youWon);
  document.querySelector('#slot-you .card')?.classList.toggle('trick-loser', !youWon);
  document.querySelector('#slot-foe .card')?.classList.toggle('trick-loser', youWon);

  showBanner(
    youWon ? `✦ YOU TAKE THE TRICK · +${result.points}` : `⚓ BRINE TAKES THE TRICK · +${result.points}`,
    youWon ? 'banner-win' : 'banner-lose',
  );
  logLine(
    `Trick ${state.trickNo}: ${youCard.name} vs ${foeCard.name} — ${explainTrick(youCard, foeCard, state.tideIndex, result)}`,
    youWon ? 'log-win' : 'log-lose',
  );
  logLine(taunt(youWon ? 'lose' : 'win', rng));
  if (youWon) sfx.winTrick(); else sfx.loseTrick();

  const oldTrump = trumpSuit(state.tideIndex);
  state.tideIndex += result.tideShift;
  const newTrump = trumpSuit(state.tideIndex);
  state.leader = result.winner;
  refresh();

  setTimeout(() => {
    if (newTrump !== oldTrump) {
      logLine(`🌊 The tide turns: trump is now ${newTrump.toUpperCase()}.`, 'log-tide');
      sfx.tide();
    } else if (result.tideShift === 0) {
      logLine('The tide holds its breath — trump unchanged.', 'log-tide');
    }
    // Draw back up while the deck lasts.
    if (state.deck.length) state.youHand.push(state.deck.pop());
    if (state.deck.length) state.foeHand.push(state.deck.pop());
    state.trickNo++;
    busy = false;
    if (state.trickNo > TRICKS_PER_MATCH && !state.suddenDeath) {
      if (state.youScore === state.foeScore) {
        state.suddenDeath = true;
        showBanner('⚔ DEAD LEVEL — SUDDEN DEATH TRICK', 'banner-tide');
        logLine('⚔ Dead level! One last trick decides the harbour.', 'log-tide');
        setTimeout(startTrick, 1400);
        refresh();
        return;
      }
      endMatch();
      return;
    }
    if (state.suddenDeath && state.youScore !== state.foeScore) { endMatch(); return; }
    startTrick();
  }, 1750);
}

function endMatch() {
  state.over = true;
  const won = state.youScore > state.foeScore;
  document.getElementById('end-title').textContent = won ? '🏆 VICTORY' : '🌊 DEFEAT';
  document.getElementById('end-title').className = won ? 'end-win' : 'end-lose';
  document.getElementById('end-sub').textContent = won
    ? 'The tide broke your way. The harbour is yours, challenger.'
    : 'Captain Brine keeps the harbour — this time. The tide always turns.';
  document.getElementById('end-art').innerHTML = won
    ? '<div class="end-fan"><span class="reef">≈</span><span class="surge">✦</span><span class="ember">▲</span></div>'
    : '<div class="end-fan sinking"><span class="stone">⬟</span><span class="anchor">⚓</span><span class="reef">≈</span></div>';
  document.getElementById('end-stats').innerHTML = `
    <div class="stat"><b>${state.youScore}</b><span>your points</span></div>
    <div class="stat"><b>${state.foeScore}</b><span>Brine's points</span></div>
    <div class="stat"><b>${state.tricksWon.you}–${state.tricksWon.foe}</b><span>tricks won</span></div>`;
  if (won) sfx.victory(); else sfx.defeat();
  showScreen('end');
}

// --- screenshot staging: ?shot=title|table|win|loss renders a fixed scene ---
function stageShot(kind) {
  rng = mulberry32(20261218);
  const deck = buildDeck(rng);
  state = {
    deck, youHand: deck.splice(0, HAND_SIZE), foeHand: deck.splice(0, HAND_SIZE),
    youScore: 27, foeScore: 21, tideIndex: 2, trickNo: 6, leader: 'you',
    selectedId: null, awaitingYou: true, ledCard: null,
    tricksWon: { you: 3, foe: 2 }, suddenDeath: false, over: false,
  };
  if (kind === 'title') { showScreen('title'); return; }
  if (kind === 'win' || kind === 'loss') {
    state.youScore = kind === 'win' ? 58 : 34;
    state.foeScore = kind === 'win' ? 41 : 61;
    state.tricksWon = kind === 'win' ? { you: 6, foe: 3 } : { you: 3, foe: 6 };
    endMatch();
    return;
  }
  // table: mid-duel, Brine has committed, a trump card is selected in your hand
  state.deck.splice(0, 10); // five tricks of draws already happened
  showScreen('table');
  document.getElementById('log').innerHTML = '';
  logLine('🌊 The tide turns: trump is now EMBER.', 'log-tide');
  logLine('Trick 5: REEF 9 vs STONE 8 — REEF was trump, it swamps the plain card.', 'log-win');
  logLine('“Mind the current, challenger.”');
  const led = state.foeHand.splice(0, 1)[0];
  showPlayed('slot-foe', led, state.tideIndex, 'from-top');
  const trumpCard = state.youHand.find((c) => c.suit === trumpSuit(state.tideIndex)) || state.youHand[0];
  state.selectedId = trumpCard.id;
  refresh();
  setPrompt(`Brine committed ${led.name}. Trump is EMBER — your glowing trump banks both cards if it holds.`);
}

// --- wiring ---
document.getElementById('btn-start').addEventListener('click', newMatch);
document.getElementById('btn-again').addEventListener('click', newMatch);
document.getElementById('btn-title').addEventListener('click', () => showScreen('title'));
document.getElementById('btn-play').addEventListener('click', playSelected);
document.getElementById('btn-restart').addEventListener('click', newMatch);
document.getElementById('btn-mute').addEventListener('click', (e) => {
  setMuted(!isMuted());
  e.currentTarget.textContent = isMuted() ? '🔇 Muted' : '🔊 Sound';
});
document.addEventListener('keydown', (e) => {
  if (!state) return;
  if (e.key >= '1' && e.key <= '5') {
    const card = state.youHand[Number(e.key) - 1];
    if (card) pickCard(card.id);
  } else if (e.key === 'Enter') {
    if (document.getElementById('screen-title').classList.contains('active')) newMatch();
    else playSelected();
  } else if (e.key.toLowerCase() === 'r') newMatch();
  else if (e.key.toLowerCase() === 'm') document.getElementById('btn-mute').click();
});

// ambient bubbles
const bubbleBox = document.getElementById('bubbles');
for (let i = 0; i < 26; i++) {
  const b = document.createElement('span');
  b.className = 'bubble';
  const size = 4 + Math.random() * 14;
  b.style.width = b.style.height = `${size}px`;
  b.style.left = `${Math.random() * 100}%`;
  b.style.animationDuration = `${7 + Math.random() * 9}s`;
  b.style.animationDelay = `${-Math.random() * 12}s`;
  bubbleBox.appendChild(b);
}

const shot = params.get('shot');
if (shot) stageShot(shot);
else showScreen('title');
