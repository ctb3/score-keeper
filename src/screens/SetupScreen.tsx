import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { useNavigate } from 'react-router-dom';

import { TopBar } from '../components/TopBar';
import { playerColor } from '../game/fiveCrowns';
import { DEFAULT_GAME_TYPE, GAMES, type GameTypeId } from '../game/games';
import { cssVars } from '../lib/style';
import { TrashIcon } from '../components/TrashIcon';
import { useStore } from '../store/gameStore';

const MIN_PLAYERS = 2;

export function SetupScreen() {
  const navigate = useNavigate();
  const createGame = useStore((state) => state.createGame);
  const recentNames = useStore((state) => state.recentNames);

  const [type, setType] = useState<GameTypeId>(DEFAULT_GAME_TYPE);
  const [names, setNames] = useState<string[]>(['', '']);

  const inputs = useRef<(HTMLInputElement | null)[]>([]);
  const handles = useRef<(HTMLButtonElement | null)[]>([]);
  const list = useRef<HTMLDivElement>(null);

  // Set when a seat or its handle should take focus once it has rendered.
  const [focusSeat, setFocusSeat] = useState<number | null>(null);
  const [focusHandle, setFocusHandle] = useState<number | null>(null);

  // The seat under the finger. The ref is what the move maths reads — a state
  // updater has to stay pure, so it can't be the thing driving the reorder.
  const dragFrom = useRef<number | null>(null);
  const [dragging, setDragging] = useState<number | null>(null);

  useEffect(() => {
    if (focusSeat === null) return;
    inputs.current[focusSeat]?.focus();
    setFocusSeat(null);
  }, [focusSeat]);

  useEffect(() => {
    if (focusHandle === null) return;
    handles.current[focusHandle]?.focus();
    setFocusHandle(null);
  }, [focusHandle]);

  /**
   * Reordering runs on pointer events rather than HTML5 drag-and-drop, which
   * does nothing on touch — and a phone is where this app is actually used.
   * Rows swap under the finger as it passes them, so there is no floating clone
   * to keep in sync. Listeners live on the window because reordering replaces
   * the row that started the gesture.
   */
  useEffect(() => {
    if (dragging === null) return;

    function seatIndexAt(clientY: number): number | null {
      const rows = Array.from(list.current?.children ?? []) as HTMLElement[];
      for (const [index, row] of rows.entries()) {
        const box = row.getBoundingClientRect();
        if (clientY < box.bottom) return index;
      }
      return rows.length ? rows.length - 1 : null;
    }

    function onMove(event: PointerEvent) {
      event.preventDefault();
      const from = dragFrom.current;
      if (from === null) return;

      const to = seatIndexAt(event.clientY);
      if (to === null || to === from) return;

      moveSeat(from, to);
      dragFrom.current = to;
      setDragging(to);
    }

    function onEnd() {
      dragFrom.current = null;
      setDragging(null);
    }

    window.addEventListener('pointermove', onMove, { passive: false });
    window.addEventListener('pointerup', onEnd);
    window.addEventListener('pointercancel', onEnd);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onEnd);
      window.removeEventListener('pointercancel', onEnd);
    };
    // Keyed on whether a drag is running, not which seat: re-binding on every
    // reorder would drop pointer moves mid-gesture.
  }, [dragging !== null]);

  // Blank seats are simply dropped, so an extra tap on "Add Player" costs nothing.
  const filled = names.map((name) => name.trim()).filter(Boolean);
  const canStart = filled.length >= MIN_PLAYERS;

  function setName(index: number, value: string) {
    setNames((current) => current.map((name, i) => (i === index ? value : name)));
  }

  function addPlayer(name = '') {
    setNames((current) => [...current, name]);
  }

  function removePlayer(index: number) {
    setNames((current) =>
      current.length <= MIN_PLAYERS ? current : current.filter((_, i) => i !== index),
    );
  }

  /**
   * Enter walks down the roster. From a named last seat it adds the next one and
   * goes there, so a whole table can be typed without reaching for Add Player;
   * from an empty one it just closes the keyboard, since there is nobody left.
   */
  function onNameKeyDown(event: KeyboardEvent<HTMLInputElement>, index: number) {
    if (event.key !== 'Enter') return;
    event.preventDefault();

    const next = inputs.current[index + 1];
    if (next) {
      next.focus();
      return;
    }

    if (names[index]?.trim()) {
      addPlayer();
      setFocusSeat(index + 1);
    } else {
      event.currentTarget.blur();
    }
  }

  function moveSeat(from: number, to: number) {
    setNames((current) => {
      if (to < 0 || to >= current.length || from === to) return current;
      const next = [...current];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved ?? '');
      return next;
    });
  }

  /** Arrow keys on a focused handle, so the roster is orderable without a pointer. */
  function onHandleKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const step = event.key === 'ArrowUp' ? -1 : event.key === 'ArrowDown' ? 1 : 0;
    if (!step) return;
    event.preventDefault();

    const to = index + step;
    if (to < 0 || to >= names.length) return;
    moveSeat(index, to);
    // The row moved, so the handle has to be chased to keep the keyboard on it.
    setFocusHandle(to);
  }

  function start() {
    if (!canStart) return;
    navigate(`/g/${createGame(filled, type)}`, { replace: true });
  }

  // Names from past games that aren't already at the table.
  const suggestions = recentNames.filter(
    (name) => !names.some((entry) => entry.trim().toLowerCase() === name.toLowerCase()),
  );

  return (
    <div className="app">
      <TopBar title="New Game" back="/" />

      <main className="screen">
        <section className="section">
          <label className="field">
            <span className="eyebrow">Game</span>
            <select
              className="field__select"
              value={type}
              onChange={(event) => setType(event.target.value as GameTypeId)}
            >
              {GAMES.map((game) => (
                <option key={game.id} value={game.id}>
                  {game.name}
                </option>
              ))}
            </select>
          </label>
          <p className="field__hint">{GAMES.find((game) => game.id === type)?.tagline}</p>
        </section>

        <section className="section">
          <h2 className="eyebrow">Players · in deal order</h2>
          <div className="stack" ref={list}>
            {names.map((name, index) => (
              <div
                className={`seat${dragging === index ? ' seat--dragging' : ''}`}
                key={index}
              >
                <span className="dot" style={cssVars({ '--dot-color': playerColor(index) })} />
                <input
                  ref={(element) => {
                    inputs.current[index] = element;
                  }}
                  className="seat__input"
                  value={name}
                  onChange={(event) => setName(index, event.target.value)}
                  onKeyDown={(event) => onNameKeyDown(event, index)}
                  placeholder={`Player ${index + 1}`}
                  aria-label={`Player ${index + 1} name`}
                  autoComplete="off"
                  autoCapitalize="words"
                  // "done" only on the last seat while it is still empty — that is
                  // the one case where Enter stops rather than moves on.
                  enterKeyHint={
                    index === names.length - 1 && !name.trim() ? 'done' : 'next'
                  }
                />
                <div className="seat__controls">
                  <button
                    ref={(element) => {
                      handles.current[index] = element;
                    }}
                    className="btn btn--icon seat__grip"
                    onPointerDown={(event) => {
                      // Only a primary press, and never the browser's own drag.
                      if (event.button !== 0) return;
                      event.preventDefault();
                      // preventDefault leaves focus where it was, which would
                      // light up a second row and hold the keyboard open.
                      if (document.activeElement instanceof HTMLElement) {
                        document.activeElement.blur();
                      }
                      dragFrom.current = index;
                      setDragging(index);
                    }}
                    onKeyDown={(event) => onHandleKeyDown(event, index)}
                    disabled={names.length <= 1}
                    aria-label={`Reorder ${name || `player ${index + 1}`}, currently ${
                      index + 1
                    } of ${names.length}. Drag, or use the arrow keys.`}
                  >
                    <Grip />
                  </button>
                  <button
                    className="btn btn--icon"
                    onClick={() => removePlayer(index)}
                    disabled={names.length <= MIN_PLAYERS}
                    aria-label={`Remove ${name || `player ${index + 1}`}`}
                  >
                    <TrashIcon size={17} />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <button className="btn btn--block" onClick={() => addPlayer()}>
            Add Player
          </button>
        </section>

        {suggestions.length > 0 && (
          <section className="section">
            <h2 className="eyebrow">Played before</h2>
            <div className="chips">
              {suggestions.map((name) => (
                <button key={name} className="chip" onClick={() => addPlayer(name)}>
                  {name}
                </button>
              ))}
            </div>
          </section>
        )}
      </main>

      <div className="dock">
        <button className="btn btn--primary btn--block" onClick={start} disabled={!canStart}>
          Start Game
        </button>
        {!canStart && (
          <p className="dock__hint">Name at least two players to start.</p>
        )}
      </div>
    </div>
  );
}

function Grip() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="currentColor" aria-hidden="true">
      {[5, 9, 13].map((y) => (
        <g key={y}>
          <circle cx="6.5" cy={y} r="1.35" />
          <circle cx="11.5" cy={y} r="1.35" />
        </g>
      ))}
    </svg>
  );
}
