import { beforeEach, describe, expect, it } from 'vitest';

import { TOTAL_ROUNDS, standings, totals } from '../game/fiveCrowns';
import { useStore } from './gameStore';
import type { PlayerId } from './types';

const store = () => useStore.getState();

function reset() {
  localStorage.clear();
  useStore.setState({ games: {}, draft: null, recentNames: [] });
}

/** Score a round by roster position. */
function play(gameId: string, values: number[]) {
  const game = store().games[gameId];
  if (!game) throw new Error('no game');
  const scores: Record<PlayerId, number> = {};
  game.players.forEach((player, index) => {
    scores[player.id] = values[index] ?? 0;
  });
  store().submitRound(gameId, scores);
}

describe('playing a game', () => {
  beforeEach(reset);

  it('runs from setup to a winner', () => {
    const id = store().createGame(['Dana', 'Ravi']);

    for (let round = 0; round < TOTAL_ROUNDS; round++) {
      expect(store().games[id]?.status).toBe('active');
      play(id, [5, 12]);
    }

    const game = store().games[id];
    expect(game?.rounds).toHaveLength(TOTAL_ROUNDS);
    expect(game?.status).toBe('finished');
    expect(totals(game!)).toEqual({
      [game!.players[0]!.id]: 55,
      [game!.players[1]!.id]: 132,
    });
    expect(game?.winnerIds).toEqual([game?.players[0]?.id]);
  });

  it('refuses a twelfth round', () => {
    const id = store().createGame(['Dana', 'Ravi']);
    for (let round = 0; round < TOTAL_ROUNDS + 3; round++) play(id, [1, 2]);
    expect(store().games[id]?.rounds).toHaveLength(TOTAL_ROUNDS);
  });

  it('reopens the game when the last round is undone', () => {
    const id = store().createGame(['Dana', 'Ravi']);
    for (let round = 0; round < TOTAL_ROUNDS; round++) play(id, [5, 12]);
    expect(store().games[id]?.status).toBe('finished');

    store().undoLastRound(id);
    const game = store().games[id];
    expect(game?.status).toBe('active');
    expect(game?.winnerIds).toEqual([]);
    expect(game?.rounds).toHaveLength(TOTAL_ROUNDS - 1);
  });

  it('recomputes the winner when an early round is corrected', () => {
    const id = store().createGame(['Dana', 'Ravi']);
    for (let round = 0; round < TOTAL_ROUNDS; round++) play(id, [5, 12]);

    const before = store().games[id]!;
    expect(before.winnerIds).toEqual([before.players[0]!.id]);

    // Dana actually held 200 in round 1.
    store().editRound(id, 0, { ...before.rounds[0]!.scores, [before.players[0]!.id]: 200 });

    const after = store().games[id]!;
    expect(totals(after)[after.players[0]!.id]).toBe(250);
    expect(after.winnerIds).toEqual([after.players[1]!.id]);
    expect(after.status).toBe('finished');
  });

  it('keeps standings in seat order when totals tie', () => {
    const id = store().createGame(['Dana', 'Ravi', 'Mei']);
    play(id, [10, 10, 4]);

    const table = standings(store().games[id]!);
    expect(table.map((row) => row.name)).toEqual(['Mei', 'Dana', 'Ravi']);
    expect(table.map((row) => row.place)).toEqual([1, 2, 2]);
  });
});

describe('the draft', () => {
  beforeEach(reset);

  it('survives a reload and clears once the round is saved', () => {
    const id = store().createGame(['Dana', 'Ravi']);
    const dana = store().games[id]!.players[0]!.id;

    store().startDraft(id, 0);
    store().setDraftValue(dana, '4');

    // What a refresh reads back.
    const saved = JSON.parse(localStorage.getItem('score-keeper/v1') ?? '{}');
    expect(saved.state.draft).toMatchObject({ gameId: id, roundIndex: 0 });
    expect(saved.state.draft.values[dana]).toBe('4');

    play(id, [4, 9]);
    expect(store().draft).toBeNull();
  });

  it('keeps what was typed when the same round is reopened', () => {
    const id = store().createGame(['Dana', 'Ravi']);
    const dana = store().games[id]!.players[0]!.id;

    store().startDraft(id, 0);
    store().setDraftValue(dana, '17');
    store().startDraft(id, 0);

    expect(store().draft?.values[dana]).toBe('17');
  });

  it('starts clean on a different round', () => {
    const id = store().createGame(['Dana', 'Ravi']);
    const dana = store().games[id]!.players[0]!.id;

    store().startDraft(id, 0);
    store().setDraftValue(dana, '17');
    store().startDraft(id, 1);

    expect(store().draft?.values).toEqual({});
  });
});

describe('the game type', () => {
  beforeEach(reset);

  it('records what is being played and defaults to 5 Crowns', () => {
    const id = store().createGame(['Dana', 'Ravi']);
    expect(store().games[id]?.type).toBe('five-crowns');
  });

  it('carries the type into a rematch', () => {
    const first = store().createGame(['Dana', 'Ravi'], 'five-crowns');
    const second = store().playAgain(first);
    expect(store().games[second!]?.type).toBe('five-crowns');
  });

  it('finishes a Monikers game after three rounds, not eleven', () => {
    const id = store().createGame(['Red', 'Blue'], 'monikers');

    play(id, [7, 5]);
    play(id, [4, 6]);
    expect(store().games[id]?.status).toBe('active');

    play(id, [3, 9]);
    const game = store().games[id]!;
    expect(game.rounds).toHaveLength(3);
    expect(game.status).toBe('finished');
    // Highest total wins here, so Blue's 20 beats Red's 14.
    expect(game.winnerIds).toEqual([game.players[1]!.id]);

    // And a fourth round is refused.
    play(id, [1, 1]);
    expect(store().games[id]?.rounds).toHaveLength(3);
  });
});

describe('teams', () => {
  beforeEach(reset);

  it('keeps who is on each team, and carries them into a rematch', () => {
    const id = store().createGame(
      [
        { name: 'Red', members: ['Dana', 'Ravi'] },
        { name: 'Blue', members: ['Mei'] },
      ],
      'monikers',
    );

    const [red, blue] = store().games[id]!.players;
    expect(red).toMatchObject({ name: 'Red', seat: 0, members: ['Dana', 'Ravi'] });
    expect(blue).toMatchObject({ name: 'Blue', seat: 1, members: ['Mei'] });

    const again = store().playAgain(id);
    expect(store().games[again!]?.players[0]?.members).toEqual(['Dana', 'Ravi']);
  });

  it('drops blank members and leaves a memberless team without the field', () => {
    const id = store().createGame(
      [{ name: 'Red', members: ['Dana', '  ', ''] }, { name: 'Blue', members: [] }],
      'monikers',
    );

    const [red, blue] = store().games[id]!.players;
    expect(red?.members).toEqual(['Dana']);
    expect(blue?.members).toBeUndefined();
  });

  it('suggests the people, not the team names', () => {
    store().createGame(
      [
        { name: 'Red', members: ['Dana', 'Ravi'] },
        { name: 'Blue', members: ['Mei'] },
      ],
      'monikers',
    );

    expect(store().recentNames).toEqual(['Dana', 'Ravi', 'Mei']);
  });

  it('migrates a v1 payload: adds the type, drops the entry-mode setting', () => {
    // A v1 payload, as written by the first shipped version.
    const v1 = {
      state: {
        games: {
          old: {
            id: 'old',
            createdAt: 1,
            updatedAt: 1,
            players: [{ id: 'a', name: 'Dana', seat: 0 }],
            rounds: [],
            status: 'active',
            winnerIds: [],
          },
        },
        settings: { entryMode: 'keypad' },
        draft: null,
        recentNames: ['Dana'],
      },
      version: 1,
    };
    localStorage.setItem('score-keeper/v1', JSON.stringify(v1));

    return useStore.persist.rehydrate()?.then(() => {
      expect(store().games.old?.type).toBe('five-crowns');
      expect(store().games.old?.players[0]?.name).toBe('Dana');
      expect(store().recentNames).toEqual(['Dana']);
      expect('settings' in store()).toBe(false);
    });
  });
});

describe('the game list', () => {
  beforeEach(reset);

  it('remembers players for the next game and offers a rematch', () => {
    const first = store().createGame(['Dana', 'Ravi']);
    expect(store().recentNames).toEqual(['Dana', 'Ravi']);

    const second = store().playAgain(first);
    expect(second).toBeTruthy();
    expect(store().games[second!]?.players.map((player) => player.name)).toEqual(['Dana', 'Ravi']);
    // A rematch is a new game, not a reset of the old one.
    expect(second).not.toBe(first);
    expect(store().games[first]).toBeDefined();
  });

  it('does not pile up duplicate names', () => {
    store().createGame(['Dana', 'Ravi']);
    store().createGame(['Ravi', 'Mei']);
    expect(store().recentNames).toEqual(['Ravi', 'Mei', 'Dana']);
  });

  it('deletes a game and drops its draft', () => {
    const id = store().createGame(['Dana', 'Ravi']);
    store().startDraft(id, 0);
    store().deleteGame(id);

    expect(store().games[id]).toBeUndefined();
    expect(store().draft).toBeNull();
  });
});
