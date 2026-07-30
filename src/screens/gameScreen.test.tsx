import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';

import { WILD_RANKS, rankName } from '../game/fiveCrowns';
import { useStore } from '../store/gameStore';
import { GameScreen } from './GameScreen';

const store = () => useStore.getState();

function seedGame(names = ['Dana', 'Ravi']) {
  localStorage.clear();
  useStore.setState({ games: {}, draft: null, recentNames: [] });
  return store().createGame(names);
}

function renderGame(gameId: string) {
  return render(
    <MemoryRouter initialEntries={[`/g/${gameId}`]}>
      <Routes>
        <Route path="/g/:gameId" element={<GameScreen />} />
        <Route path="/g/:gameId/results" element={<p>results screen</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

// Cells are labelled the way the round is spoken, so the Kings row is "the
// Kings" and not "the Ks" — the same words the dock button uses.
const cell = (name: string, rank: (typeof WILD_RANKS)[number]) =>
  screen.getByLabelText(
    `${name}, the ${rankName(WILD_RANKS.indexOf(rank))}`,
  ) as HTMLInputElement;

describe('entering a round in the table', () => {
  let gameId = '';
  beforeEach(() => {
    gameId = seedGame();
  });

  it('opens a row, takes a score per player and saves it', () => {
    renderGame(gameId);

    fireEvent.click(screen.getByRole('button', { name: 'Enter the 3s' }));
    fireEvent.change(cell('Dana', '3'), { target: { value: '12' } });
    fireEvent.change(cell('Ravi', '3'), { target: { value: '7' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save the 3s' }));

    const game = store().games[gameId]!;
    const [dana, ravi] = game.players;
    expect(game.rounds).toHaveLength(1);
    expect(game.rounds[0]!.scores[dana!.id]).toBe(12);
    expect(game.rounds[0]!.scores[ravi!.id]).toBe(7);
    // The dock moves on to the next round.
    expect(screen.getByRole('button', { name: 'Enter the 4s' })).toBeDefined();
  });

  it('focuses the first cell as soon as the row opens', () => {
    renderGame(gameId);
    fireEvent.click(screen.getByRole('button', { name: 'Enter the 3s' }));
    expect(document.activeElement).toBe(cell('Dana', '3'));
  });

  it('walks along the row on enter, and saves from the last cell', () => {
    renderGame(gameId);
    fireEvent.click(screen.getByRole('button', { name: 'Enter the 3s' }));

    fireEvent.change(cell('Dana', '3'), { target: { value: '9' } });
    fireEvent.keyDown(cell('Dana', '3'), { key: 'Enter' });
    expect(document.activeElement).toBe(cell('Ravi', '3'));

    fireEvent.change(cell('Ravi', '3'), { target: { value: '4' } });
    fireEvent.keyDown(cell('Ravi', '3'), { key: 'Enter' });

    const game = store().games[gameId]!;
    expect(game.rounds).toHaveLength(1);
    expect(game.rounds[0]!.scores[game.players[0]!.id]).toBe(9);
    expect(game.rounds[0]!.scores[game.players[1]!.id]).toBe(4);
  });

  it('counts an untouched cell as zero', () => {
    renderGame(gameId);
    fireEvent.click(screen.getByRole('button', { name: 'Enter the 3s' }));
    fireEvent.change(cell('Ravi', '3'), { target: { value: '9' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save the 3s' }));

    expect(store().games[gameId]!.rounds[0]!.scores[store().games[gameId]!.players[0]!.id]).toBe(0);
  });

  it('ignores anything that is not a digit', () => {
    renderGame(gameId);
    fireEvent.click(screen.getByRole('button', { name: 'Enter the 3s' }));
    fireEvent.change(cell('Dana', '3'), { target: { value: '-2a3' } });
    expect(cell('Dana', '3').value).toBe('23');
  });

  it('cancels without recording anything', () => {
    renderGame(gameId);
    fireEvent.click(screen.getByRole('button', { name: 'Enter the 3s' }));
    fireEvent.change(cell('Dana', '3'), { target: { value: '12' } });
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(store().games[gameId]!.rounds).toHaveLength(0);
    expect(store().draft).toBeNull();
    expect(screen.getByRole('button', { name: 'Enter the 3s' })).toBeDefined();
  });

  it('asks once before accepting a score no hand could hold', () => {
    renderGame(gameId);
    fireEvent.click(screen.getByRole('button', { name: 'Enter the 3s' }));
    // The 3s round deals 3 cards, so 150 is the ceiling.
    fireEvent.change(cell('Dana', '3'), { target: { value: '999' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save the 3s' }));

    expect(store().games[gameId]!.rounds).toHaveLength(0);
    expect(screen.getByText(/more than 150/)).toBeDefined();

    fireEvent.click(screen.getByRole('button', { name: 'Save the 3s' }));
    expect(store().games[gameId]!.rounds).toHaveLength(1);
  });

  it('goes to the results after the Kings round', () => {
    const game = store().games[gameId]!;
    const scores = Object.fromEntries(game.players.map((player) => [player.id, 5]));
    for (let round = 0; round < 10; round++) store().submitRound(gameId, scores);

    renderGame(gameId);
    fireEvent.click(screen.getByRole('button', { name: 'Enter the Kings' }));
    fireEvent.change(cell('Dana', 'K'), { target: { value: '3' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save the Kings' }));

    expect(screen.getByText('results screen')).toBeDefined();
    expect(store().games[gameId]!.status).toBe('finished');
  });
});

describe('correcting a round already played', () => {
  it('edits in place, and the standings follow', () => {
    const gameId = seedGame(['Dana', 'Ravi']);
    const [dana, ravi] = store().games[gameId]!.players;
    store().submitRound(gameId, { [dana!.id]: 12, [ravi!.id]: 7 });

    const { container } = renderGame(gameId);
    const firstCell = container.querySelectorAll('.htable tbody td')[0]!;
    fireEvent.click(firstCell);

    const input = screen.getByLabelText('Dana, the 3s') as HTMLInputElement;
    fireEvent.change(input, { target: { value: '2' } });
    fireEvent.blur(input);

    expect(store().games[gameId]!.rounds[0]!.scores[dana!.id]).toBe(2);
    // Dana is now ahead, and the table has no input left open.
    expect(screen.queryByLabelText('Dana, the 3s')).toBeNull();
  });
});
