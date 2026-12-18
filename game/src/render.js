// render.js — DOM cards, HUD, tide gauge and harbour log.
import { cardGlyph, cardSuitName, suitById } from './deck.js';
import { trumpSuit } from './rules.js';

const $ = (id) => document.getElementById(id);

export function cardElement(card, tideIndex, opts = {}) {
  const el = document.createElement('div');
  const suitCls = card.kind === 'suit' ? card.suit : card.kind;
  el.className = `card ${suitCls}` + (opts.small ? ' small' : '');
  if (card.kind === 'suit' && card.suit === trumpSuit(tideIndex)) el.classList.add('is-trump');
  if (card.kind === 'surge') el.classList.add('is-trump');
  const pips = '●'.repeat(card.pips) + '○'.repeat(2 - card.pips);
  const role = card.kind === 'surge' ? 'WILD TRUMP'
    : card.kind === 'anchor' ? 'UNTRUMPABLE'
    : (card.suit === trumpSuit(tideIndex) ? '★ TRUMP' : 'plain');
  el.innerHTML = `
    <div class="card-top"><span class="card-val">${card.value}</span><span class="card-glyph-sm">${cardGlyph(card)}</span></div>
    <div class="card-glyph">${cardGlyph(card)}</div>
    <div class="card-name">${cardSuitName(card)}</div>
    <div class="card-role">${role}</div>
    <div class="card-pips" title="Tide shift if this card wins">${pips}<span>tide</span></div>`;
  el.dataset.cardId = card.id;
  return el;
}

export function cardBackElement() {
  const el = document.createElement('div');
  el.className = 'card back';
  el.innerHTML = '<div class="back-wave">≈≈≈</div><div class="back-anchor">⚓</div><div class="back-wave">≈≈≈</div>';
  return el;
}

export function renderHands(state, onPick) {
  const foe = $('foe-hand');
  foe.innerHTML = '';
  state.foeHand.forEach(() => foe.appendChild(cardBackElement()));

  const you = $('you-hand');
  you.innerHTML = '';
  state.youHand.forEach((card, i) => {
    const el = cardElement(card, state.tideIndex);
    el.classList.add('playable');
    if (state.selectedId === card.id) el.classList.add('selected');
    if (!state.awaitingYou) el.classList.add('dimmed');
    el.style.animationDelay = `${i * 60}ms`;
    const key = document.createElement('div');
    key.className = 'card-key';
    key.textContent = String(i + 1);
    el.appendChild(key);
    el.addEventListener('click', () => onPick(card.id));
    you.appendChild(el);
  });
  $('deck-count').textContent = String(state.deck.length);
}

export function renderHud(state) {
  $('you-score').textContent = state.youScore;
  $('foe-score').textContent = state.foeScore;
  const scale = Math.max(40, state.youScore, state.foeScore);
  $('you-bar').style.width = `${(state.youScore / scale) * 100}%`;
  $('foe-bar').style.width = `${(state.foeScore / scale) * 100}%`;
  const trump = suitById(trumpSuit(state.tideIndex));
  const tideSuit = $('tide-suit');
  tideSuit.textContent = `${trump.glyph} ${trump.name}`;
  tideSuit.className = `tide-${trump.cls}`;
  // Marker sits over the trump segment of the Stone|Reef|Ember track.
  const pos = { stone: '16%', reef: '50%', ember: '84%' }[trump.id];
  $('tide-marker').style.left = pos;
  $('trick-label').textContent = state.suddenDeath
    ? 'SUDDEN DEATH'
    : `TRICK ${Math.min(state.trickNo, 9)} / 9`;
}

export function showPlayed(slotId, card, tideIndex, fromClass) {
  const slot = $(slotId);
  slot.innerHTML = '';
  const el = cardElement(card, tideIndex);
  el.classList.add('played', fromClass);
  slot.appendChild(el);
  return el;
}

export function clearSlots() {
  $('slot-you').innerHTML = '';
  $('slot-foe').innerHTML = '';
}

export function setPrompt(text) { $('prompt').textContent = text; }

export function showBanner(text, cls) {
  const b = $('banner');
  b.textContent = text;
  b.className = `show ${cls}`;
}
export function hideBanner() { $('banner').className = 'hidden'; }

export function logLine(text, cls = '') {
  const ul = $('log');
  const li = document.createElement('li');
  li.textContent = text;
  if (cls) li.className = cls;
  ul.prepend(li);
  while (ul.children.length > 7) ul.lastChild.remove();
}

export function showScreen(name) {
  for (const id of ['screen-title', 'screen-table', 'screen-end']) {
    $(id).classList.toggle('active', id === `screen-${name}`);
  }
}
