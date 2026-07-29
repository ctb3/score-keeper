# score-keeper

App to keep score of different games. First game: **5 Crowns**.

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
