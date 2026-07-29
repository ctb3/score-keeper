import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { useNavigate } from 'react-router-dom';

import { TopBar } from '../components/TopBar';
import { DEFAULT_GAME_TYPE, GAMES, type GameTypeId } from '../game/games';
import { TrashIcon } from '../components/TrashIcon';
import { useStore } from '../store/gameStore';

const MIN_PLAYERS = 2;

/** A seat in flight: where it started, where the pointer is, and the row pitch. */
interface Drag {
  from: number;
  startY: number;
  y: number;
  /** Distance between one row's top and the next, so a gap is exactly one seat. */
  pitch: number;
}

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

/** Which slot the lifted seat would land in right now. */
function dropIndex(drag: Drag, count: number): number {
  const moved = Math.round((drag.y - drag.startY) / drag.pitch);
  return clamp(drag.from + moved, 0, count - 1);
}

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

  // The seat in flight. The ref is what the pointer handlers read; the state is
  // only there to drive the render.
  const dragRef = useRef<Drag | null>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  // True for the single frame the drop commits in. See the effect below.
  const [settling, setSettling] = useState(false);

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
   *
   * Nothing moves in the DOM until the drop. The lifted seat is translated to
   * follow the pointer, and the seats it has passed slide one place to open the
   * gap, which is what makes the reorder readable rather than a jumping list.
   */
  useEffect(() => {
    if (!drag) return;

    function onMove(event: PointerEvent) {
      event.preventDefault();
      const current = dragRef.current;
      if (!current) return;

      const next = { ...current, y: event.clientY };
      dragRef.current = next;
      setDrag(next);
    }

    function onEnd() {
      const current = dragRef.current;
      if (current) {
        const count = list.current?.children.length ?? 0;
        const to = dropIndex(current, count);
        if (to !== current.from) moveSeat(current.from, to);
      }
      dragRef.current = null;
      setDrag(null);
      setSettling(true);
    }

    window.addEventListener('pointermove', onMove, { passive: false });
    window.addEventListener('pointerup', onEnd);
    window.addEventListener('pointercancel', onEnd);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onEnd);
      window.removeEventListener('pointercancel', onEnd);
    };
    // Keyed on whether a drag is running, not its position: re-binding on every
    // pointer move would drop events mid-gesture.
  }, [drag !== null]);

  /**
   * At the drop the rows still hold the offsets that opened the gap, and the new
   * order is already rendered. Letting those offsets transition back to zero
   * would replay the reorder as a shuffle — with the wrong names in the wrong
   * rows. So the transition is suppressed for the frame that commits, and
   * restored only once the browser has actually painted everything in place.
   *
   * The nesting matters: restoring on the first frame lets both the suppressed
   * and restored styles land in a single paint, and the transition runs after
   * all. The second frame guarantees a paint has happened in between.
   */
  useEffect(() => {
    if (!settling) return;
    let painted = 0;
    const committed = requestAnimationFrame(() => {
      painted = requestAnimationFrame(() => setSettling(false));
    });
    return () => {
      cancelAnimationFrame(committed);
      cancelAnimationFrame(painted);
    };
  }, [settling]);

  function startDrag(index: number, clientY: number) {
    const rows = Array.from(list.current?.children ?? []) as HTMLElement[];
    const first = rows[0]?.getBoundingClientRect();
    const second = rows[1]?.getBoundingClientRect();
    // Row pitch includes the gap between rows, so one step is exactly one seat.
    const pitch = first && second ? second.top - first.top : (first?.height ?? 56);

    const next = { from: index, startY: clientY, y: clientY, pitch };
    dragRef.current = next;
    setDrag(next);
  }

  const dragTo = drag ? dropIndex(drag, names.length) : null;

  /**
   * The lifted seat tracks the pointer; the ones between where it came from and
   * where it would land shift a single place to make room.
   */
  function seatOffset(index: number): number {
    if (!drag || dragTo === null) return 0;
    if (index === drag.from) return drag.y - drag.startY;
    if (dragTo > drag.from && index > drag.from && index <= dragTo) return -drag.pitch;
    if (dragTo < drag.from && index >= dragTo && index < drag.from) return drag.pitch;
    return 0;
  }

  function seatTransform(index: number): string {
    const shift = `translateY(${seatOffset(index)}px)`;
    // A touch of scale so the lifted seat reads as picked up off the stack.
    return drag?.from === index ? `${shift} scale(1.02)` : shift;
  }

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
          <div className={`stack${settling ? ' stack--settling' : ''}`} ref={list}>
            {names.map((name, index) => (
              <div
                className={`seat${drag?.from === index ? ' seat--lifted' : ''}`}
                key={index}
                style={{ transform: seatTransform(index) }}
              >
                <button
                  ref={(element) => {
                    handles.current[index] = element;
                  }}
                  className="btn btn--icon seat__grip"
                  onPointerDown={(event) => {
                    // Only a primary press, and never the browser's own drag.
                    if (event.button !== 0) return;
                    event.preventDefault();
                    // preventDefault leaves focus where it was, which would light
                    // up a second row and hold the phone keyboard open.
                    if (document.activeElement instanceof HTMLElement) {
                      document.activeElement.blur();
                    }
                    startDrag(index, event.clientY);
                  }}
                  onKeyDown={(event) => onHandleKeyDown(event, index)}
                  disabled={names.length <= 1}
                  aria-label={`Reorder ${name || `player ${index + 1}`}, currently ${
                    index + 1
                  } of ${names.length}. Drag, or use the arrow keys.`}
                >
                  <Grip />
                </button>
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
                <button
                  className="btn btn--icon"
                  onClick={() => removePlayer(index)}
                  disabled={names.length <= MIN_PLAYERS}
                  aria-label={`Remove ${name || `player ${index + 1}`}`}
                >
                  <TrashIcon size={17} />
                </button>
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
