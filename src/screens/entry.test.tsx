import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';

import { useStore } from '../store/gameStore';
import { EntryScreen } from './EntryScreen';

const store = () => useStore.getState();

function seedGame(names = ['Dana', 'Ravi']) {
  localStorage.clear();
  useStore.setState({
    games: {},
    settings: { entryMode: 'keypad' },
    draft: null,
    recentNames: [],
  });
  return store().createGame(names);
}

function renderEntry(gameId: string) {
  render(
    <MemoryRouter initialEntries={[`/g/${gameId}/enter`]}>
      <Routes>
        <Route path="/g/:gameId/enter" element={<EntryScreen />} />
        <Route path="/g/:gameId" element={<p>scores screen</p>} />
        <Route path="/g/:gameId/results" element={<p>results screen</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

const key = (label: string) => screen.getByRole('button', { name: label });

describe('keypad entry', () => {
  let gameId = '';
  beforeEach(() => {
    gameId = seedGame();
  });

  it('records a round one player at a time', () => {
    renderEntry(gameId);

    expect(screen.getByRole('heading', { name: 'Dana' })).toBeDefined();
    fireEvent.click(key('1'));
    fireEvent.click(key('2'));
    fireEvent.click(screen.getByRole('button', { name: /^Next/ }));

    expect(screen.getByRole('heading', { name: 'Ravi' })).toBeDefined();
    fireEvent.click(key('7'));
    fireEvent.click(screen.getByRole('button', { name: 'Save round 1' }));

    const game = store().games[gameId]!;
    const [dana, ravi] = game.players;
    expect(game.rounds).toHaveLength(1);
    expect(game.rounds[0]!.scores[dana!.id]).toBe(12);
    expect(game.rounds[0]!.scores[ravi!.id]).toBe(7);
    expect(screen.getByText('scores screen')).toBeDefined();
  });

  it('counts an untouched player as zero', () => {
    renderEntry(gameId);
    fireEvent.click(screen.getByRole('button', { name: /^Next/ }));
    fireEvent.click(key('9'));
    fireEvent.click(screen.getByRole('button', { name: 'Save round 1' }));

    const game = store().games[gameId]!;
    expect(game.rounds[0]!.scores[game.players[0]!.id]).toBe(0);
  });

  it('lets you step back and correct the previous player', () => {
    renderEntry(gameId);
    fireEvent.click(key('5'));
    fireEvent.click(screen.getByRole('button', { name: /^Next/ }));
    fireEvent.click(key('Back'));

    expect(screen.getByRole('heading', { name: 'Dana' })).toBeDefined();
    fireEvent.click(key('Delete last digit'));
    fireEvent.click(key('8'));
    fireEvent.click(screen.getByRole('button', { name: /^Next/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Save round 1' }));

    expect(store().games[gameId]!.rounds[0]!.scores[store().games[gameId]!.players[0]!.id]).toBe(8);
  });

  it('asks once before accepting a score no hand could hold', () => {
    renderEntry(gameId);
    // Round 1 deals 3 cards, so 150 is the ceiling.
    fireEvent.click(key('9'));
    fireEvent.click(key('9'));
    fireEvent.click(key('9'));
    fireEvent.click(screen.getByRole('button', { name: /^Next/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Save round 1' }));

    expect(store().games[gameId]!.rounds).toHaveLength(0);
    expect(screen.getByText(/more than 150/)).toBeDefined();

    fireEvent.click(screen.getByRole('button', { name: 'Save round 1' }));
    expect(store().games[gameId]!.rounds).toHaveLength(1);
  });

  it('goes to the results after the eleventh round', () => {
    const game = store().games[gameId]!;
    const scores = Object.fromEntries(game.players.map((player) => [player.id, 5]));
    for (let round = 0; round < 10; round++) store().submitRound(gameId, scores);

    renderEntry(gameId);
    fireEvent.click(key('3'));
    fireEvent.click(screen.getByRole('button', { name: /^Next/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Save round 11' }));

    expect(screen.getByText('results screen')).toBeDefined();
    expect(store().games[gameId]!.status).toBe('finished');
  });
});

describe('grid entry', () => {
  it('saves every player from one screen and shares the draft with the keypad', () => {
    const gameId = seedGame(['Dana', 'Ravi', 'Mei']);
    renderEntry(gameId);

    // A score typed on the keypad is still there after switching modes.
    fireEvent.click(key('4'));
    fireEvent.click(screen.getByRole('button', { name: 'Grid' }));

    const dana = screen.getByLabelText('Dana score') as HTMLInputElement;
    expect(dana.value).toBe('4');

    fireEvent.change(dana, { target: { value: '11' } });
    fireEvent.change(screen.getByLabelText('Ravi score'), { target: { value: '26' } });
    // Mei is left blank on purpose — she went out.
    fireEvent.click(screen.getByRole('button', { name: 'Save round 1' }));

    const game = store().games[gameId]!;
    const [d, r, m] = game.players;
    expect(game.rounds[0]!.scores).toEqual({ [d!.id]: 11, [r!.id]: 26, [m!.id]: 0 });
  });

  it('ignores anything that is not a digit', () => {
    const gameId = seedGame();
    renderEntry(gameId);
    fireEvent.click(screen.getByRole('button', { name: 'Grid' }));

    const dana = screen.getByLabelText('Dana score') as HTMLInputElement;
    fireEvent.change(dana, { target: { value: '-2a3' } });
    expect(dana.value).toBe('23');
  });
});
