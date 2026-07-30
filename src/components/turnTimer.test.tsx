import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { TurnTimer } from './TurnTimer';

const clock = () => screen.getByRole('timer').textContent;
const button = (name: string) => screen.getByRole('button', { name });

/** Let the interval fire and React flush the state it set. */
function tick(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

describe('the turn timer', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    // jsdom has neither, and the timer is expected to survive their absence.
    vi.stubGlobal('navigator', Object.assign(navigator, { vibrate: vi.fn() }));
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('starts at a full minute', () => {
    render(<TurnTimer />);
    expect(clock()).toBe('1:00');
    expect(button('Start Turn')).toBeDefined();
  });

  it('counts down while it runs', () => {
    render(<TurnTimer />);
    fireEvent.click(button('Start Turn'));

    tick(15_000);
    expect(clock()).toBe('0:45');
  });

  it('buzzes when the minute is up, and offers the next turn', () => {
    render(<TurnTimer />);
    fireEvent.click(button('Start Turn'));

    tick(59_000);
    expect(navigator.vibrate).not.toHaveBeenCalled();

    tick(1_000);
    expect(clock()).toBe('0:00');
    expect(navigator.vibrate).toHaveBeenCalled();
    expect(button('Next Turn')).toBeDefined();
  });

  it('holds where it is when paused, and picks up from there', () => {
    render(<TurnTimer />);
    fireEvent.click(button('Start Turn'));

    tick(20_000);
    fireEvent.click(button('Pause'));
    expect(clock()).toBe('0:40');

    // Time passing while paused costs nothing.
    tick(30_000);
    expect(clock()).toBe('0:40');

    fireEvent.click(button('Resume'));
    tick(10_000);
    expect(clock()).toBe('0:30');
  });

  it('goes back to a full minute on reset', () => {
    render(<TurnTimer />);
    fireEvent.click(button('Start Turn'));
    tick(20_000);

    fireEvent.click(button('Reset'));
    expect(clock()).toBe('1:00');
    expect(button('Start Turn')).toBeDefined();
  });

  it('starts a fresh minute after time is up', () => {
    render(<TurnTimer />);
    fireEvent.click(button('Start Turn'));
    tick(60_000);

    fireEvent.click(button('Next Turn'));
    expect(clock()).toBe('1:00');

    tick(5_000);
    expect(clock()).toBe('0:55');
  });
});
