import { describe, expect, it } from 'vitest';

import type { Game, PlayerId } from '../store/types';
import { TOTAL_ROUNDS, monikers } from './monikers';

function makeGame(names: string[], rounds: number[][] = []): Game {
  const players = names.map((name, seat) => ({ id: `t${seat}`, name, seat }));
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
    status: rounds.length >= TOTAL_ROUNDS ? 'finished' : 'active',
    winnerIds: [],
    type: 'monikers',
  };
}

describe('round shape', () => {
  it('runs three rounds, hardest last', () => {
    expect(monikers.totalRounds).toBe(3);
    expect([0, 1, 2].map((i) => monikers.roundTitle(i))).toEqual([
      'Describe It',
      'One Word',
      'Charades',
    ]);
  });

  it('names rounds by number, in the words the dock uses', () => {
    expect(monikers.roundName(0)).toBe('Round 1');
    expect(monikers.roundLabel(2)).toBe('3');
    expect(monikers.roundDetail(1)).toBe('round 2 of 3 · same deck');
  });

  it('refuses a fourth round', () => {
    expect(() => monikers.roundTitle(3)).toThrow(RangeError);
  });

  it('has no plausible ceiling, because the deck size is never recorded', () => {
    expect(monikers.ceiling).toBeUndefined();
  });

  it('scores teams, and says so', () => {
    expect(monikers.teams).toBe(true);
    expect(monikers.entity).toEqual({ one: 'Team', many: 'Teams' });
    expect(monikers.timer).toBe(true);
  });
});

describe('completion', () => {
  it('is over after the third round, not before', () => {
    expect(monikers.isComplete(makeGame(['Red', 'Blue'], [[5, 4], [6, 6]]))).toBe(false);
    expect(monikers.isComplete(makeGame(['Red', 'Blue'], [[5, 4], [6, 6], [3, 9]]))).toBe(true);
  });

  it('names no winner until the deck has been through three times', () => {
    expect(monikers.winnerIds(makeGame(['Red', 'Blue'], [[9, 1], [9, 1]]))).toEqual([]);
  });
});

describe('standings', () => {
  it('puts the highest total first', () => {
    const game = makeGame(['Red', 'Blue', 'Green'], [[4, 9, 6], [3, 2, 8]]);
    const table = monikers.standings(game);

    expect(table.map((row) => row.name)).toEqual(['Green', 'Blue', 'Red']);
    expect(table.map((row) => row.total)).toEqual([14, 11, 7]);
    expect(table.map((row) => row.place)).toEqual([1, 2, 3]);
  });

  it('shares a place on equal totals, in seat order', () => {
    const table = monikers.standings(makeGame(['Red', 'Blue', 'Green'], [[6, 8, 6]]));

    expect(table.map((row) => row.name)).toEqual(['Blue', 'Red', 'Green']);
    expect(table.map((row) => row.place)).toEqual([1, 2, 2]);
  });

  it('carries the last round as the delta', () => {
    const table = monikers.standings(makeGame(['Red', 'Blue'], [[4, 9], [7, 1]]));
    expect(table.map((row) => row.lastDelta)).toEqual([7, 1]);
  });
});

describe('the lead', () => {
  it('follows the highest running total', () => {
    // Blue is ahead after one round; Red overtakes in the second.
    const game = makeGame(['Red', 'Blue'], [[4, 9], [12, 1]]);

    expect(monikers.leaderAfterRound(game, 0)).toBe('t1');
    expect(monikers.leaderAfterRound(game, 1)).toBe('t0');
  });

  it('has no leader on a tie, or before a round is played', () => {
    const game = makeGame(['Red', 'Blue'], [[5, 5]]);
    expect(monikers.leaderAfterRound(game, 0)).toBeNull();
    expect(monikers.leaderAfterRound(game, 1)).toBeNull();
  });
});

describe('winning', () => {
  it('is the highest total after three rounds', () => {
    const game = makeGame(['Red', 'Blue'], [[4, 9], [7, 1], [6, 2]]);
    expect(monikers.totals(game)).toEqual({ t0: 17, t1: 12 });
    expect(monikers.winnerIds(game)).toEqual(['t0']);
  });

  it('names everyone tied at the top', () => {
    const game = makeGame(['Red', 'Blue', 'Green'], [[4, 4, 1], [3, 3, 2], [2, 2, 3]]);
    expect(monikers.winnerIds(game)).toEqual(['t0', 't1']);
  });
});
