# score-keeper

App to keep score of different games. So far: **5 Crowns** and **Monikers**.

Live at **[score.ctb3.net](https://score.ctb3.net)**. Mobile-first, installable
as a PWA, works offline, and recovers everything on refresh — including a
half-typed round.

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

## Deployment

Hosted on **AWS Amplify** (app `d1cl4hadt11pgi`, `us-east-2`, account
`619467956318`). Pushing to `main` builds and deploys automatically — there is
no manual deploy step and no deploy script. Amplify also manages the TLS
certificate and the Route53 records for `score.ctb3.net`; the `ctb3.net` zone
lives in the same account, so nothing about DNS is hand-maintained.

The build spec lives in `amplify.yml` and the response headers in
`customHttp.yml`, both in this repo rather than in the Amplify console, so they
are reviewable and versioned. They are two files because Amplify only honours
`customHeaders` from `customHttp.yml` — putting them in `amplify.yml` fails
silently, with a green build and no headers applied.

**The caching split is the important part.** Everything under `/assets/` is
content-hashed by Vite and cached for a year. `sw.js` is deliberately
`must-revalidate`: the service worker is what notices a new version, so a cached
one pins every visitor to whatever build they first loaded — permanently, with
no error anywhere to tell you. If a deploy ever seems not to reach people, check
that header first:

```sh
curl -sI https://score.ctb3.net/sw.js | grep -i cache-control
```

## Running it as a container

Production is a static deploy, so nothing runs this image — it exists to serve
the production build locally and to keep the app portable if it ever moves off
Amplify.

```sh
docker build -t score-keeper .
docker run --rm -p 5183:80 score-keeper
```

`nginx.conf` mirrors the cache rules from `amplify.yml`, so the container
behaves like production rather than merely serving the same bytes. Port 5183
matches `npm run dev`, so it shares an origin — and therefore the saved games —
with the dev server.

## Setting up a roster

Which editor setup shows follows the game's `teams` flag: a flat roster in deal
order for 5 Crowns, team cards for Monikers.

Enter walks down the seats, and from a named last seat it opens the next one, so
a whole table is typed in one run without reaching for Add Player. A trailing
blank seat is dropped when the game starts.

Deal order is set by dragging the grip on the left of a seat. That runs on
**pointer events, not HTML5 drag-and-drop** — `dragstart` never fires on touch,
and a phone is where this app is actually used.

Nothing moves in the DOM until the drop. The lifted seat is translated to follow
the pointer, and the seats it has passed slide one place to open the gap, which
is what makes the reorder readable rather than a list that jumps under your
finger. A step is one row *pitch* — row height plus the gap — measured from the
live layout, so it stays correct if the row size changes.

The same handle takes **arrow keys** when focused, which is the only way the
list is orderable without a pointer at all.

Team cards nest instead: a team name, then the people on it, with Enter walking
down a team the same way. There is no drag, because Monikers has no deal order.
A team with players but no name of its own is numbered — **Team 2** — rather
than blocking the start, and a card left entirely empty is dropped.

## Rounds are named, not numbered

Players call a round by its wild rank — "the 5s", "the Jacks" — and never by its
number, because round 3 is the one with 5s wild. So the app leads with the rank
and keeps the count as supporting detail: **5s wild**, `5 cards · round 3 of 11`.

Monikers rounds do have names of their own — **One Word**, `round 2 of 3 · same
deck` — so the same two lines carry both games. `roundName` is the form that
reads mid-sentence, and it is what the dock button and the cell labels use:
"Save the Kings", "Save Round 2".

## How 5 Crowns scores

Eleven rounds. Round *n* deals *n+2* cards, and the rank matching the hand size
is wild — round 1 deals 3 cards with 3s wild, up to round 11 dealing 13 with
Kings wild. Jokers are always wild.

At the end of a round each player scores whatever is left in their hand: 3–10 at
face value, J 11, Q 12, K 13, Joker 50. Wild cards count their printed value.
Whoever went out has nothing left, so they score 0 — the app treats that as an
ordinary zero and doesn't ask who it was.

Lowest total after eleven rounds wins.

## How Monikers scores

One deck, three passes. Teams take turns clueing as many cards as they can
inside a minute, and every card guessed is a point for the clueing team. When
the deck runs out the round ends, the same cards shuffle back in, and the next
round makes them harder to give away: **Describe It**, then **One Word**, then
**Charades**.

Highest total after three rounds wins — the only structural difference from 5
Crowns, and the whole of what `direction: 'high'` means.

The app scores; it does not deal. There is no digital deck, so it never knows
how many cards are in play and never queries a round total as implausible. What
it does bring is the clock: a 60-second turn timer above the standings, counting
against a deadline rather than a decrementing counter, because a phone that
locks would otherwise let the minute quietly run long. It buzzes and vibrates at
zero. The `AudioContext` is opened on the Start tap, since iOS only allows audio
to begin inside a gesture and there is no gesture left when time is up.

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
| `src/game/rules.ts` | `GameRules` — everything a screen needs to know about the game in front of it — and `rulesFor`. |
| `src/game/scoring.ts` | The arithmetic every game shares, settled by round count and whether low or high wins. |
| `src/game/fiveCrowns.ts`, `src/game/monikers.ts` | One module per game. Pure, no React. |
| `src/store/gameStore.ts` | Zustand store persisted to `localStorage` under `score-keeper/v1`. |
| `src/store/useRoundDraft.ts` | The round being typed but not yet saved. |
| `src/screens/` | One file per screen. `setup/` holds the two roster editors. |
| `src/components/RoundRail.tsx` | The round rail under the header — one segment per round. |
| `src/components/RoundTable.tsx` | Every round, always on screen. Entry and editing both live here. |
| `src/components/TurnTimer.tsx` | The turn clock, for games that play against one. |
| `src/styles/tokens.css` | Palette, type scale, spacing. Start here to restyle. |

Totals, standings, the current round and the winner are always derived from
`game.rounds`, never stored. Correcting an old round from the history table
fixes everything downstream on its own.

## Adding a game

No screen and no store action knows a game by name — they all read `GameRules`
from `rulesFor(game.type)`. So a third game is:

1. A module beside `fiveCrowns.ts` and `monikers.ts` exporting one `GameRules`.
   Spread `makeScoring({ totalRounds, direction })` into it for the arithmetic,
   and supply the copy: what the rounds are called, what the roster is called,
   the help sheet.
2. An entry in `GAMES`.
3. Its own rules test, the way `monikers.test.ts` does it.

Two flags on the rules decide the shape of the app around the game: `teams`
picks the team editor over the flat roster in setup, and `timer` puts the turn
clock on the game screen. `ceiling` is optional — leave it off and no entry is
ever queried as a typo.

A team is not a separate type. It reuses `Player`, because a team keeps exactly
one score per round, which is what a player is; the people on it ride along in
`Player.members` for display.
