import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';

import { useStore } from '../store/gameStore';
import { SetupScreen } from './SetupScreen';

function renderSetup() {
  localStorage.clear();
  useStore.setState({ games: {}, draft: null, recentNames: [] });

  return render(
    <MemoryRouter initialEntries={['/new']}>
      <Routes>
        <Route path="/new" element={<SetupScreen />} />
        <Route path="/g/:gameId" element={<p>game screen</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

const seat = (n: number) => screen.getByLabelText(`Player ${n} name`) as HTMLInputElement;
const seats = () => screen.getAllByPlaceholderText(/^Player \d+$/);

describe('typing the roster', () => {
  beforeEach(renderSetup);

  it('moves to the next seat on enter', () => {
    fireEvent.change(seat(1), { target: { value: 'Dana' } });
    fireEvent.keyDown(seat(1), { key: 'Enter' });
    expect(document.activeElement).toBe(seat(2));
  });

  it('adds a seat and goes there when enter comes from a named last seat', () => {
    fireEvent.change(seat(1), { target: { value: 'Dana' } });
    fireEvent.change(seat(2), { target: { value: 'Ravi' } });
    expect(seats()).toHaveLength(2);

    fireEvent.keyDown(seat(2), { key: 'Enter' });

    expect(seats()).toHaveLength(3);
    expect(document.activeElement).toBe(seat(3));
    expect(seat(3).value).toBe('');
  });

  it('lets a whole table be typed without touching Add Player', () => {
    for (const [i, name] of ['Dana', 'Ravi', 'Mei', 'Tomasz'].entries()) {
      fireEvent.change(seat(i + 1), { target: { value: name } });
      fireEvent.keyDown(seat(i + 1), { key: 'Enter' });
    }

    // Four names typed, plus the empty seat the last Enter opened.
    expect(seats()).toHaveLength(5);
    expect([1, 2, 3, 4].map((n) => seat(n).value)).toEqual(['Dana', 'Ravi', 'Mei', 'Tomasz']);
  });

  it('stops rather than adding an empty seat when the last one is blank', () => {
    fireEvent.change(seat(1), { target: { value: 'Dana' } });
    fireEvent.keyDown(seat(2), { key: 'Enter' });

    expect(seats()).toHaveLength(2);
    expect(document.activeElement).not.toBe(seat(2));
  });

  it('promises "done" only where enter actually stops', () => {
    // jsdom doesn't implement the enterKeyHint property, so read the attribute.
    const hint = (n: number) => seat(n).getAttribute('enterkeyhint');

    // Last seat, still empty.
    expect(hint(2)).toBe('done');
    expect(hint(1)).toBe('next');

    // Naming it means enter will carry on, so the hint changes with it.
    fireEvent.change(seat(2), { target: { value: 'Ravi' } });
    expect(hint(2)).toBe('next');
  });

  it('leaves the trailing blank seat out of the game', () => {
    fireEvent.change(seat(1), { target: { value: 'Dana' } });
    fireEvent.change(seat(2), { target: { value: 'Ravi' } });
    fireEvent.keyDown(seat(2), { key: 'Enter' });
    expect(seats()).toHaveLength(3);

    fireEvent.click(screen.getByRole('button', { name: 'Start Game' }));

    const game = Object.values(useStore.getState().games)[0];
    expect(game?.players.map((player) => player.name)).toEqual(['Dana', 'Ravi']);
    expect(screen.getByText('game screen')).toBeDefined();
  });
});
