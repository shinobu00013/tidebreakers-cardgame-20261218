# TIDEBREAKERS — a card duel ruled by the tide

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/shinobu00013/tidebreakers-cardgame-20261218/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/shinobu00013/tidebreakers-cardgame-20261218/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

Entry for the make.fun bounty [Make the best card game](https://make.fun/bounty/best-card-game-20261218-0000).

**TIDEBREAKERS** is a nine-trick card duel against Captain Brine where winning
a trick moves the tide — and the tide decides which suit is trump next.

- **Commit in secret.** Both captains pick a card blind and flip together.
  Trump beats plain; higher value wins inside a class; the winner banks
  *both* cards' values as points.
- **Move the tide.** Three suits — ⬟ Stone, ≈ Reef, ▲ Ember — sit on a tide
  wheel. The winning card's tide pips (low cards carry 2, high cards 0)
  rotate trump for the next trick. Win ugly now, or set up your hand?
- **Break it.** ✦ Surge is wild trump. ⚓ Anchor cannot be trumped and freezes
  the tide solid. Most points after 9 tricks takes the harbour; a dead level
  score goes to a sudden-death trick.

Captain Brine reads the tide too: he saves specials for fat pots, sheds
cheap losers, keeps tide levers in reserve, and slams big trumps when the
current favours him.

## Play

Static files, no build step, no network:

```sh
cd game && python3 -m http.server 8080   # then open http://localhost:8080
```

Mouse, or keys `1`–`5` to pick, `Enter` to play, `R` restart, `M` mute.

## Layout

- `game/index.html` + `game/src/` — the game (`deck.js`, `rules.js`, `ai.js`,
  `render.js`, `audio.js`, `main.js`, `style.css`), plain ES modules.
- `main.ts` + `vendor/makefun-game.ts` — hands `game/` and `screenshots/` to
  the grader and writes the dossier.
- `screenshots/` — title, mid-duel table, victory and defeat screens, real
  renders of the game's own code (`?shot=title|table|win|loss&seed=7`).

MIT licensed. Original idea, names and art.
