import { describe, expect, it } from 'vitest';

import type { Game, PlayerId } from '../store/types';
import { makeScoring, playerColor } from './scoring';

function makeGame(names: string[], rounds: number[][]): Game {
  const players = names.map((name, seat) => ({ id: `p${seat}`, name, seat }));
  return {
    id: 'g1',
    createdAt: 0,
    updatedAt: 0,
    players,
    rounds: rounds.map((scores, index) => ({
      index,
      scores: Object.fromEntries(
        players.map((player, seat) => [player.id, scores[seat] ?? 0]),
      ) as Record<PlayerId, number>,
    })),
    status: 'active',
    winnerIds: [],
    type: 'five-crowns',
  };
}

const low = makeScoring({ totalRounds: 2, direction: 'low' });
const high = makeScoring({ totalRounds: 2, direction: 'high' });

/** Totals: A 7, B 12, C 3. */
const game = makeGame(['A', 'B', 'C'], [[4, 9, 1], [3, 3, 2]]);

describe('direction', () => {
  it('reverses the standings and nothing else', () => {
    expect(low.standings(game).map((row) => row.name)).toEqual(['C', 'A', 'B']);
    expect(high.standings(game).map((row) => row.name)).toEqual(['B', 'A', 'C']);

    expect(low.totals(game)).toEqual(high.totals(game));
  });

  it('flips who is leading', () => {
    expect(low.leaderAfterRound(game, 1)).toBe('p2');
    expect(high.leaderAfterRound(game, 1)).toBe('p1');
  });

  it('flips who wins', () => {
    expect(low.winnerIds(game)).toEqual(['p2']);
    expect(high.winnerIds(game)).toEqual(['p1']);
  });
});

describe('shared arithmetic', () => {
  it('totals only the rounds asked for', () => {
    expect(low.totals(game, 1)).toEqual({ p0: 4, p1: 9, p2: 1 });
    expect(low.totals(game)).toEqual({ p0: 7, p1: 12, p2: 3 });
  });

  it('counts a player missing from a round as zero', () => {
    const sparse = makeGame(['A', 'B'], [[5, 5]]);
    sparse.rounds[0]!.scores = { p0: 5 };
    expect(low.totals(sparse)).toEqual({ p0: 5, p1: 0 });
  });

  it('reports the round now being played, and stops at the last', () => {
    expect(low.currentRoundIndex(game)).toBe(2);
    expect(low.isComplete(game)).toBe(true);
    expect(low.isComplete(makeGame(['A'], [[1]]))).toBe(false);
  });

  it('has no leader for a round that has not been played', () => {
    expect(low.leaderAfterRound(game, 2)).toBeNull();
    expect(low.leaderAfterRound(game, -1)).toBeNull();
  });
});

describe('identity colors', () => {
  it('gives each seat its own, and cycles at twelve', () => {
    expect(playerColor(0)).toBe('var(--p-1)');
    expect(playerColor(11)).toBe('var(--p-12)');
    expect(playerColor(12)).toBe('var(--p-1)');
  });
});
