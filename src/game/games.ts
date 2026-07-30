/**
 * The games this app can score. The registry is the menu; the rules live in a
 * module per game (`fiveCrowns.ts`, `monikers.ts`) and are reached through
 * `rulesFor` in `rules.ts`. A third game is a third module, an entry here, and
 * nothing else — no screen or store knows any game by name.
 */
export const GAMES = [
  {
    id: 'five-crowns',
    name: '5 Crowns',
    tagline: '11 rounds · lowest total wins',
  },
  {
    id: 'monikers',
    name: 'Monikers',
    tagline: '3 rounds · same deck · highest total wins',
  },
] as const;

export type GameTypeId = (typeof GAMES)[number]['id'];

export const DEFAULT_GAME_TYPE: GameTypeId = 'five-crowns';

export function gameName(id: GameTypeId): string {
  return GAMES.find((game) => game.id === id)?.name ?? id;
}
