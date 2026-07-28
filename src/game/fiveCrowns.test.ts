import { describe, expect, it } from 'vitest';

import type { Game, PlayerId } from '../store/types';
import {
  TOTAL_ROUNDS,
  currentRoundIndex,
  handSize,
  isComplete,
  isValidScore,
  leaderAfterRound,
  maxPlausibleScore,
  playerColor,
  rankName,
  roundDetail,
  roundTitle,
  standings,
  totals,
  wildRank,
  winnerIds,
} from './fiveCrowns';

function makeGame(names: string[], rounds: number[][] = []): Game {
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
    status: rounds.length >= TOTAL_ROUNDS ? 'finished' : 'active',
    winnerIds: [],
    type: 'five-crowns',
  };
}

/** Eleven rounds where `a` always scores `aScore` and `b` always scores `bScore`. */
function fullGame(aScore: number, bScore: number): Game {
  return makeGame(
    ['A', 'B'],
    Array.from({ length: TOTAL_ROUNDS }, () => [aScore, bScore]),
  );
}

describe('round shape', () => {
  it('deals 3 cards in round 1 and 13 in round 11', () => {
    expect(handSize(0)).toBe(3);
    expect(handSize(10)).toBe(13);
  });

  it('makes the rank matching the hand size wild, every round', () => {
    const expected = ['3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
    for (let i = 0; i < TOTAL_ROUNDS; i++) {
      expect(wildRank(i)).toBe(expected[i]);
    }
    // Face cards are the only ranks whose wild round isn't its own face value.
    expect(handSize(8)).toBe(11);
    expect(wildRank(8)).toBe('J');
  });

  it('rejects a twelfth round', () => {
    expect(() => wildRank(TOTAL_ROUNDS)).toThrow(RangeError);
  });

  it('names a round after its wild rank, spelling out face cards', () => {
    expect(rankName(2)).toBe('5s');
    expect(rankName(8)).toBe('Jacks');
    expect(rankName(10)).toBe('Kings');
    expect(roundTitle(2)).toBe('5s wild');
  });

  it('keeps the count as the supporting detail', () => {
    expect(roundDetail(2)).toBe('5 cards · round 3 of 11');
  });
});

describe('totals', () => {
  it('sums every round, counting a zero like any other score', () => {
    const game = makeGame(['A', 'B', 'C'], [
      [0, 15, 22],
      [7, 0, 31],
    ]);
    expect(totals(game)).toEqual({ p0: 7, p1: 15, p2: 53 });
  });

  it('starts everyone at zero before round 1', () => {
    expect(totals(makeGame(['A', 'B']))).toEqual({ p0: 0, p1: 0 });
  });

  it('can stop partway for the crown rail', () => {
    const game = makeGame(['A', 'B'], [
      [5, 10],
      [50, 0],
    ]);
    expect(totals(game, 1)).toEqual({ p0: 5, p1: 10 });
    expect(totals(game, 2)).toEqual({ p0: 55, p1: 10 });
  });
});

describe('standings', () => {
  it('sorts lowest total first and reports the last round score', () => {
    const game = makeGame(['A', 'B', 'C'], [
      [30, 5, 12],
      [0, 40, 12],
    ]);
    const table = standings(game);

    expect(table.map((row) => row.name)).toEqual(['C', 'A', 'B']);
    expect(table.map((row) => row.total)).toEqual([24, 30, 45]);
    expect(table.map((row) => row.lastDelta)).toEqual([12, 0, 40]);
  });

  it('shares a place on equal totals and breaks the display order by seat', () => {
    const game = makeGame(['A', 'B', 'C'], [[10, 10, 25]]);
    const table = standings(game);

    expect(table.map((row) => row.name)).toEqual(['A', 'B', 'C']);
    expect(table.map((row) => row.place)).toEqual([1, 1, 3]);
  });

  it('has no last-round delta before the first round is entered', () => {
    expect(standings(makeGame(['A', 'B'])).every((row) => row.lastDelta === null)).toBe(true);
  });
});

describe('leaderAfterRound', () => {
  it('follows the lead as it changes hands', () => {
    const game = makeGame(['A', 'B'], [
      [5, 20],
      [40, 0],
    ]);
    expect(leaderAfterRound(game, 0)).toBe('p0');
    expect(leaderAfterRound(game, 1)).toBe('p1');
  });

  it('reports no leader while the lead is tied or the round is unplayed', () => {
    const game = makeGame(['A', 'B'], [[10, 10]]);
    expect(leaderAfterRound(game, 0)).toBeNull();
    expect(leaderAfterRound(game, 1)).toBeNull();
    expect(leaderAfterRound(game, -1)).toBeNull();
  });
});

describe('finishing', () => {
  it('is complete only after eleven rounds', () => {
    expect(isComplete(makeGame(['A', 'B'], [[1, 2]]))).toBe(false);
    expect(isComplete(fullGame(1, 2))).toBe(true);
    expect(currentRoundIndex(makeGame(['A', 'B'], [[1, 2]]))).toBe(1);
  });

  it('awards the win to the lowest total', () => {
    expect(winnerIds(fullGame(3, 9))).toEqual(['p0']);
  });

  it('awards a shared win on a tie', () => {
    expect(winnerIds(fullGame(7, 7))).toEqual(['p0', 'p1']);
  });

  it('names no winner mid-game', () => {
    expect(winnerIds(makeGame(['A', 'B'], [[1, 99]]))).toEqual([]);
  });

  it('recomputes the winner when an earlier round is corrected', () => {
    const game = fullGame(3, 9);
    expect(winnerIds(game)).toEqual(['p0']);

    // Round 3 was misheard: A actually held 100, not 3.
    const corrected: Game = {
      ...game,
      rounds: game.rounds.map((round, index) =>
        index === 2 ? { ...round, scores: { ...round.scores, p0: 100 } } : round,
      ),
    };
    expect(totals(corrected).p0).toBe(3 * 10 + 100);
    expect(winnerIds(corrected)).toEqual(['p1']);
  });
});

describe('player colors', () => {
  it('gives the first twelve seats their own color', () => {
    const colors = Array.from({ length: 12 }, (_, seat) => playerColor(seat));
    expect(new Set(colors).size).toBe(12);
  });

  it('cycles rather than running out, so the table can be any size', () => {
    expect(playerColor(12)).toBe(playerColor(0));
    expect(playerColor(30)).toBe(playerColor(6));
  });
});

describe('score validation', () => {
  it('accepts zero and whole numbers, rejects negatives and fractions', () => {
    expect(isValidScore(0)).toBe(true);
    expect(isValidScore(37)).toBe(true);
    expect(isValidScore(-1)).toBe(false);
    expect(isValidScore(2.5)).toBe(false);
    expect(isValidScore(Number.NaN)).toBe(false);
  });

  it('sets the soft ceiling at a hand of nothing but jokers', () => {
    expect(maxPlausibleScore(0)).toBe(150); // 3 cards
    expect(maxPlausibleScore(10)).toBe(650); // 13 cards
  });
});
