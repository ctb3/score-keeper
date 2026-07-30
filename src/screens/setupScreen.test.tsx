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

describe('building teams', () => {
  beforeEach(renderSetup);

  const pickMonikers = () =>
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'monikers' } });

  const teamName = (n: number) => screen.getByLabelText(`Team ${n} name`) as HTMLInputElement;
  const member = (team: string, n: number) =>
    screen.getByLabelText(`Player ${n} on ${team}`) as HTMLInputElement;

  it('swaps the flat roster for team cards', () => {
    expect(screen.queryByLabelText('Player 1 name')).toBeDefined();

    pickMonikers();

    expect(screen.queryByLabelText('Player 1 name')).toBeNull();
    expect(teamName(1)).toBeDefined();
    expect(teamName(2)).toBeDefined();
    expect(screen.getByRole('button', { name: 'Add Team' })).toBeDefined();
  });

  it('will not start until two teams have something in them', () => {
    pickMonikers();
    const start = screen.getByRole('button', { name: 'Start Game' }) as HTMLButtonElement;
    expect(start.disabled).toBe(true);
    expect(screen.getByText('Name at least two teams to start.')).toBeDefined();

    fireEvent.change(teamName(1), { target: { value: 'Red' } });
    expect(start.disabled).toBe(true);

    fireEvent.change(teamName(2), { target: { value: 'Blue' } });
    expect(start.disabled).toBe(false);
  });

  it('walks down a team on enter, adding a player from the last row', () => {
    pickMonikers();
    fireEvent.change(teamName(1), { target: { value: 'Red' } });

    // Enter off the team's name drops into its first player.
    fireEvent.keyDown(teamName(1), { key: 'Enter' });
    expect(document.activeElement).toBe(member('Red', 1));

    fireEvent.change(member('Red', 1), { target: { value: 'Dana' } });
    fireEvent.keyDown(member('Red', 1), { key: 'Enter' });

    expect(member('Red', 2)).toBeDefined();
    expect(document.activeElement).toBe(member('Red', 2));
  });

  it('starts a game of teams, each carrying its players', () => {
    pickMonikers();

    fireEvent.change(teamName(1), { target: { value: 'Red' } });
    fireEvent.change(member('Red', 1), { target: { value: 'Dana' } });
    fireEvent.click(screen.getAllByRole('button', { name: 'Add Player' })[0]!);
    fireEvent.change(member('Red', 2), { target: { value: 'Ravi' } });

    fireEvent.change(teamName(2), { target: { value: 'Blue' } });
    fireEvent.change(member('Blue', 1), { target: { value: 'Mei' } });

    fireEvent.click(screen.getByRole('button', { name: 'Start Game' }));

    const game = Object.values(useStore.getState().games)[0];
    expect(game?.type).toBe('monikers');
    expect(game?.players.map((player) => player.name)).toEqual(['Red', 'Blue']);
    expect(game?.players.map((player) => player.members)).toEqual([['Dana', 'Ravi'], ['Mei']]);
    expect(screen.getByText('game screen')).toBeDefined();
  });

  it('numbers a team that was given players but no name', () => {
    pickMonikers();
    fireEvent.change(member('Team 1', 1), { target: { value: 'Dana' } });
    fireEvent.change(member('Team 2', 1), { target: { value: 'Mei' } });

    fireEvent.click(screen.getByRole('button', { name: 'Start Game' }));

    const game = Object.values(useStore.getState().games)[0];
    expect(game?.players.map((player) => player.name)).toEqual(['Team 1', 'Team 2']);
  });
});

/**
 * The drag itself needs real layout — jsdom reports every element at 0x0, so
 * seatIndexAt can't resolve a row. Dragging is verified in the browser; these
 * cover the keyboard path, which is the accessible half of the same control.
 */
describe('reordering the roster by keyboard', () => {
  beforeEach(renderSetup);

  const grip = (name: string) =>
    screen.getByRole('button', { name: new RegExp(`^Reorder ${name}`) });
  const order = () => seats().map((input) => (input as HTMLInputElement).value);

  function threePlayers() {
    fireEvent.change(seat(1), { target: { value: 'Dana' } });
    fireEvent.change(seat(2), { target: { value: 'Ravi' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add Player' }));
    fireEvent.change(seat(3), { target: { value: 'Mei' } });
  }

  it('moves a seat down and keeps the keyboard on its handle', () => {
    threePlayers();
    fireEvent.keyDown(grip('Dana'), { key: 'ArrowDown' });

    expect(order()).toEqual(['Ravi', 'Dana', 'Mei']);
    expect(document.activeElement).toBe(grip('Dana'));
  });

  it('moves a seat up', () => {
    threePlayers();
    fireEvent.keyDown(grip('Mei'), { key: 'ArrowUp' });
    expect(order()).toEqual(['Dana', 'Mei', 'Ravi']);
  });

  it('does nothing at either end', () => {
    threePlayers();
    fireEvent.keyDown(grip('Dana'), { key: 'ArrowUp' });
    expect(order()).toEqual(['Dana', 'Ravi', 'Mei']);

    fireEvent.keyDown(grip('Mei'), { key: 'ArrowDown' });
    expect(order()).toEqual(['Dana', 'Ravi', 'Mei']);
  });

  it('tells you where a seat sits, for screen readers', () => {
    threePlayers();
    expect(grip('Ravi').getAttribute('aria-label')).toBe(
      'Reorder Ravi, currently 2 of 3. Drag, or use the arrow keys.',
    );
  });

  it('deals in the order shown after reordering', () => {
    threePlayers();
    fireEvent.keyDown(grip('Mei'), { key: 'ArrowUp' });
    fireEvent.keyDown(grip('Mei'), { key: 'ArrowUp' });
    expect(order()).toEqual(['Mei', 'Dana', 'Ravi']);

    fireEvent.click(screen.getByRole('button', { name: 'Start Game' }));

    const game = Object.values(useStore.getState().games)[0];
    expect(game?.players.map((player) => player.name)).toEqual(['Mei', 'Dana', 'Ravi']);
    // Seat numbers follow the display order, which drives the identity colors.
    expect(game?.players.map((player) => player.seat)).toEqual([0, 1, 2]);
  });
});

