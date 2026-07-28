# score-keeper

App to keep score of different games. First game: **5 Crowns**.

Mobile-first, installable as a PWA, works offline, and recovers everything on
refresh — including a half-typed round.

## Run it

```sh
npm install
npm run dev      # http://localhost:5173
npm test         # scoring rules, store, and entry screens
npm run build    # type check + production build + service worker
npm run preview  # serve the build, for install and offline checks
```

## How 5 Crowns scores

Eleven rounds. Round *n* deals *n+2* cards, and the rank matching the hand size
is wild — round 1 deals 3 cards with 3s wild, up to round 11 dealing 13 with
Kings wild. Jokers are always wild.

At the end of a round each player scores whatever is left in their hand: 3–10 at
face value, J 11, Q 12, K 13, Joker 50. Wild cards count their printed value.
Whoever went out has nothing left, so they score 0 — the app treats that as an
ordinary zero and doesn't ask who it was.

Lowest total after eleven rounds wins.

## Two ways to enter scores

Both ship, and the segmented control at the top of the entry screen switches
between them mid-game. They share one draft, so nothing is lost switching.

- **Keypad** — one player per screen with an on-screen number pad. The native
  keyboard never opens, so the viewport never jumps.
- **Grid** — every player on one screen with numeric inputs, Enter moving down.

Leaving a field blank scores 0.

## Structure

| Path | What lives there |
| --- | --- |
| `src/game/fiveCrowns.ts` | Every rule and derived number. Pure, no React. |
| `src/store/gameStore.ts` | Zustand store persisted to `localStorage` under `score-keeper/v1`. |
| `src/store/useRoundDraft.ts` | The round being entered, shared by both entry modes. |
| `src/screens/` | One file per screen. |
| `src/components/CrownRail.tsx` | The eleven-round rail under the header. |
| `src/styles/tokens.css` | Palette, type scale, spacing. Start here to restyle. |

Totals, standings, the current round and the winner are always derived from
`game.rounds`, never stored. Correcting an old round from the history table
fixes everything downstream on its own.

## Adding a second game

Deliberately not built yet — 5 Crowns is hardcoded. The seam is
`src/game/fiveCrowns.ts`: the screens read rounds, wild ranks, and totals only
through it, so a second game means a sibling module with the same shape plus a
game picker in setup.
