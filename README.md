# score-keeper

App to keep score of different games. First game: **5 Crowns**.

Mobile-first, installable as a PWA, works offline, and recovers everything on
refresh — including a half-typed round.

## Run it

```sh
npm install
npm run dev      # http://localhost:5183
npm test         # scoring rules, the store, and the game screen
npm run build    # type check + production build + service worker
npm run preview  # serve the build on the same port, for install and offline checks
```

The port is pinned to **5183** in `vite.config.ts`, with `strictPort` so a clash
fails loudly instead of silently moving. Saved games live in `localStorage`,
which is scoped per origin — a server on a different port looks like an app that
has lost every game.

## Rounds are named, not numbered

Players call a round by its wild rank — "the 5s", "the Jacks" — and never by its
number, because round 3 is the one with 5s wild. So the app leads with the rank
and keeps the count as supporting detail: **5s wild**, `5 cards · round 3 of 11`.

## How 5 Crowns scores

Eleven rounds. Round *n* deals *n+2* cards, and the rank matching the hand size
is wild — round 1 deals 3 cards with 3s wild, up to round 11 dealing 13 with
Kings wild. Jokers are always wild.

At the end of a round each player scores whatever is left in their hand: 3–10 at
face value, J 11, Q 12, K 13, Joker 50. Wild cards count their printed value.
Whoever went out has nothing left, so they score 0 — the app treats that as an
ordinary zero and doesn't ask who it was.

Lowest total after eleven rounds wins.

## Scores are typed into the table

There is no separate entry screen. **Enter the 5s** opens a row at the bottom of
the round table and puts the cursor in the first player's cell; Enter moves
along the row, and Enter on the last cell saves the round. Any earlier score is
corrected the same way — tap it and type.

Leaving a cell blank scores 0, which is the common case: whoever went out.

A round in progress is held in the persisted draft, so a refresh mid-entry keeps
every keystroke.

## Structure

| Path | What lives there |
| --- | --- |
| `src/game/games.ts` | The registry of playable games, offered in setup. |
| `src/game/fiveCrowns.ts` | Every rule and derived number. Pure, no React. |
| `src/store/gameStore.ts` | Zustand store persisted to `localStorage` under `score-keeper/v1`. |
| `src/store/useRoundDraft.ts` | The round being typed but not yet saved. |
| `src/screens/` | One file per screen. |
| `src/components/RoundRail.tsx` | The eleven-round rail under the header. |
| `src/components/RoundTable.tsx` | Every round, always on screen. Entry and editing both live here. |
| `src/styles/tokens.css` | Palette, type scale, spacing. Start here to restyle. |

Totals, standings, the current round and the winner are always derived from
`game.rounds`, never stored. Correcting an old round from the history table
fixes everything downstream on its own.

## Adding a second game

5 Crowns is still the only implementation, but every saved game records its
`type` and setup already asks which game you're playing. A second entry means a
sibling of `fiveCrowns.ts` with the same shape, an entry in `GAMES`, and
whatever setup that game needs — teams with players on them, say, instead of a
flat roster in deal order.
