import type { Game, PlayerId } from '../store/types';

/**
 * 5 Crowns: eleven rounds. Round n deals n+2 cards, and the rank matching the
 * hand size is wild for that round — so round 1 deals 3 cards with 3s wild, and
 * round 11 deals 13 cards with Kings wild. Jokers are always wild.
 *
 * At the end of a round each player scores the cards left in their hand; the
 * player who went out has none, so they score 0. Lowest total after eleven
 * rounds wins.
 */

export const TOTAL_ROUNDS = 11;

export const WILD_RANKS = ['3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'] as const;

export type Rank = (typeof WILD_RANKS)[number];

export const CARD_VALUES: Record<Rank | 'Joker', number> = {
  '3': 3,
  '4': 4,
  '5': 5,
  '6': 6,
  '7': 7,
  '8': 8,
  '9': 9,
  '10': 10,
  J: 11,
  Q: 12,
  K: 13,
  Joker: 50,
};

const JOKER_VALUE = CARD_VALUES.Joker;

/** Cards dealt in a round. Round 0 deals 3, round 10 deals 13. */
export function handSize(roundIndex: number): number {
  return roundIndex + 3;
}

/** The wild rank for a round, which is always the rank matching the hand size. */
export function wildRank(roundIndex: number): Rank {
  const rank = WILD_RANKS[roundIndex];
  if (!rank) throw new RangeError(`No round ${roundIndex} in 5 Crowns`);
  return rank;
}

const RANK_NAMES: Partial<Record<Rank, string>> = { J: 'Jacks', Q: 'Queens', K: 'Kings' };

/**
 * What players actually call a round: "the 5s", "the Jacks". Counting rounds
 * instead ("round 3") is a constant translation step at the table, because
 * round 3 is the one with 5s wild.
 */
export function rankName(roundIndex: number): string {
  const rank = wildRank(roundIndex);
  return RANK_NAMES[rank] ?? `${rank}s`;
}

/** Headline for a round: "5s wild". */
export function roundTitle(roundIndex: number): string {
  return `${rankName(roundIndex)} wild`;
}

/** The supporting line, where the count still earns its place: how much is left. */
export function roundDetail(roundIndex: number): string {
  return `${handSize(roundIndex)} cards · round ${roundIndex + 1} of ${TOTAL_ROUNDS}`;
}

/**
 * The worst hand physically possible: every card a joker. Used as a soft ceiling
 * that asks the player to confirm rather than blocking the entry.
 */
export function maxPlausibleScore(roundIndex: number): number {
  return handSize(roundIndex) * JOKER_VALUE;
}

export function isValidScore(value: number): boolean {
  return Number.isInteger(value) && value >= 0;
}

/** The round now being played. Equals TOTAL_ROUNDS once the game is over. */
export function currentRoundIndex(game: Game): number {
  return game.rounds.length;
}

export function isComplete(game: Game): boolean {
  return game.rounds.length >= TOTAL_ROUNDS;
}

/** Running totals after the first `count` rounds. Defaults to the whole game. */
export function totals(game: Game, count: number = game.rounds.length): Record<PlayerId, number> {
  const result: Record<PlayerId, number> = {};
  for (const player of game.players) result[player.id] = 0;

  for (const round of game.rounds.slice(0, count)) {
    for (const player of game.players) {
      result[player.id] = (result[player.id] ?? 0) + (round.scores[player.id] ?? 0);
    }
  }
  return result;
}

export interface Standing {
  playerId: PlayerId;
  name: string;
  seat: number;
  total: number;
  /** 1-based; players on the same total share a place. */
  place: number;
  /** What this player scored in the most recent round, or null before round 1. */
  lastDelta: number | null;
}

/** Players ordered by total ascending. Equal totals stay in seat order. */
export function standings(game: Game): Standing[] {
  const totalByPlayer = totals(game);
  const lastRound = game.rounds[game.rounds.length - 1];

  const rows = [...game.players]
    .map((player) => ({
      playerId: player.id,
      name: player.name,
      seat: player.seat,
      total: totalByPlayer[player.id] ?? 0,
      place: 0,
      lastDelta: lastRound ? (lastRound.scores[player.id] ?? 0) : null,
    }))
    .sort((a, b) => a.total - b.total || a.seat - b.seat);

  let place = 0;
  let previousTotal: number | null = null;
  rows.forEach((row, index) => {
    if (row.total !== previousTotal) {
      place = index + 1;
      previousTotal = row.total;
    }
    row.place = place;
  });

  return rows;
}

/**
 * Who was ahead once round `roundIndex` was scored — the color source for that
 * segment of the crown rail. Null if the round has not been played, or if the
 * lead is tied.
 */
export function leaderAfterRound(game: Game, roundIndex: number): PlayerId | null {
  if (roundIndex < 0 || roundIndex >= game.rounds.length) return null;

  const totalByPlayer = totals(game, roundIndex + 1);
  const scores = game.players.map((player) => totalByPlayer[player.id] ?? 0);
  const best = Math.min(...scores);
  const leaders = game.players.filter((player) => (totalByPlayer[player.id] ?? 0) === best);

  return leaders.length === 1 && leaders[0] ? leaders[0].id : null;
}

/** Everyone tied at the lowest total. Empty until all eleven rounds are in. */
export function winnerIds(game: Game): PlayerId[] {
  if (!isComplete(game)) return [];

  const totalByPlayer = totals(game);
  const scores = game.players.map((player) => totalByPlayer[player.id] ?? 0);
  const best = Math.min(...scores);

  return game.players
    .filter((player) => (totalByPlayer[player.id] ?? 0) === best)
    .map((player) => player.id);
}

/**
 * Identity colors, starting from the deck's suits minus gold, which is reserved
 * for the round in play and the winner. Twelve of them, cycled, so the table can
 * be any size.
 */
const PLAYER_COLOR_COUNT = 12;

export function playerColor(seat: number): string {
  return `var(--p-${(seat % PLAYER_COLOR_COUNT) + 1})`;
}
