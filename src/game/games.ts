/**
 * The games this app can score. Only 5 Crowns is implemented; the registry
 * exists so setup can offer a choice and every saved game records what it is.
 * A second entry means a sibling of `fiveCrowns.ts` plus whatever setup that
 * game needs — teams, for instance, rather than a flat roster.
 */
export const GAMES = [
  {
    id: 'five-crowns',
    name: '5 Crowns',
    tagline: '11 rounds · lowest total wins',
  },
] as const;

export type GameTypeId = (typeof GAMES)[number]['id'];

export const DEFAULT_GAME_TYPE: GameTypeId = 'five-crowns';

export function gameName(id: GameTypeId): string {
  return GAMES.find((game) => game.id === id)?.name ?? id;
}
