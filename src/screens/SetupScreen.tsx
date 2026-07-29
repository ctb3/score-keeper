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
  // Set when a seat should take focus once it has rendered.
  const [focusSeat, setFocusSeat] = useState<number | null>(null);

  useEffect(() => {
    if (focusSeat === null) return;
    inputs.current[focusSeat]?.focus();
    setFocusSeat(null);
  }, [focusSeat]);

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

  function move(index: number, direction: -1 | 1) {
    const target = index + direction;
    setNames((current) => {
      if (target < 0 || target >= current.length) return current;
      const next = [...current];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved ?? '');
      return next;
    });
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
          <div className="stack">
            {names.map((name, index) => (
              <div className="seat" key={index}>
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
                <div style={{ display: 'flex' }}>
                  <button
                    className="btn btn--icon"
                    onClick={() => move(index, -1)}
                    disabled={index === 0}
                    aria-label={`Move ${name || `player ${index + 1}`} up`}
                  >
                    <Chevron up />
                  </button>
                  <button
                    className="btn btn--icon"
                    onClick={() => move(index, 1)}
                    disabled={index === names.length - 1}
                    aria-label={`Move ${name || `player ${index + 1}`} down`}
                  >
                    <Chevron />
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

function Chevron({ up = false }: { up?: boolean }) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 18 18"
      fill="none"
      aria-hidden="true"
      style={up ? { transform: 'rotate(180deg)' } : undefined}
    >
      <path
        d="M5 7l4 4 4-4"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
