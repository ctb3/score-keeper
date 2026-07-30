import type { Game, PlayerId } from '../store/types';

/**
 * The arithmetic every game shares. Totals, places, who is ahead and who won are
 * the same sums whatever is being scored — the games differ only in how many
 * rounds they run and whether the low or the high total is the good one.
 *
 * Nothing here is ever stored. Every figure follows from `game.rounds`, so
 * correcting an old score ripples through the standings, the rail and the winner
 * on its own.
 */

/** Which end of the table wins: 5 Crowns is 'low', Monikers is 'high'. */
export type Direction = 'low' | 'high';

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

export interface Scoring {
  /** The round now being played. Equals totalRounds once the game is over. */
  currentRoundIndex(game: Game): number;
  isComplete(game: Game): boolean;
  /** Running totals after the first `count` rounds. Defaults to the whole game. */
  totals(game: Game, count?: number): Record<PlayerId, number>;
  /** Players best total first. Equal totals stay in seat order. */
  standings(game: Game): Standing[];
  /** Who was ahead once this round was scored. Null if unplayed or tied. */
  leaderAfterRound(game: Game, roundIndex: number): PlayerId | null;
  /** Everyone tied at the best total. Empty until every round is in. */
  winnerIds(game: Game): PlayerId[];
}

export function makeScoring({
  totalRounds,
  direction,
}: {
  totalRounds: number;
  direction: Direction;
}): Scoring {
  const best = (scores: number[]) =>
    direction === 'low' ? Math.min(...scores) : Math.max(...scores);

  function currentRoundIndex(game: Game): number {
    return game.rounds.length;
  }

  function isComplete(game: Game): boolean {
    return game.rounds.length >= totalRounds;
  }

  function totals(game: Game, count: number = game.rounds.length): Record<PlayerId, number> {
    const result: Record<PlayerId, number> = {};
    for (const player of game.players) result[player.id] = 0;

    for (const round of game.rounds.slice(0, count)) {
      for (const player of game.players) {
        result[player.id] = (result[player.id] ?? 0) + (round.scores[player.id] ?? 0);
      }
    }
    return result;
  }

  function standings(game: Game): Standing[] {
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
      .sort(
        (a, b) =>
          (direction === 'low' ? a.total - b.total : b.total - a.total) || a.seat - b.seat,
      );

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

  function leaderAfterRound(game: Game, roundIndex: number): PlayerId | null {
    if (roundIndex < 0 || roundIndex >= game.rounds.length) return null;

    const totalByPlayer = totals(game, roundIndex + 1);
    const target = best(game.players.map((player) => totalByPlayer[player.id] ?? 0));
    const leaders = game.players.filter((player) => (totalByPlayer[player.id] ?? 0) === target);

    return leaders.length === 1 && leaders[0] ? leaders[0].id : null;
  }

  function winnerIds(game: Game): PlayerId[] {
    if (!isComplete(game)) return [];

    const totalByPlayer = totals(game);
    const target = best(game.players.map((player) => totalByPlayer[player.id] ?? 0));

    return game.players
      .filter((player) => (totalByPlayer[player.id] ?? 0) === target)
      .map((player) => player.id);
  }

  return { currentRoundIndex, isComplete, totals, standings, leaderAfterRound, winnerIds };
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
