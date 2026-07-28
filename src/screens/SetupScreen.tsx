import { useState } from 'react';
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

  // Blank seats are simply dropped, so an extra tap on "Add player" costs nothing.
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
      <TopBar title="New game" back="/" />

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
                  className="seat__input"
                  value={name}
                  onChange={(event) => setName(index, event.target.value)}
                  placeholder={`Player ${index + 1}`}
                  aria-label={`Player ${index + 1} name`}
                  autoComplete="off"
                  autoCapitalize="words"
                  enterKeyHint={index === names.length - 1 ? 'done' : 'next'}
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
            Add player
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
          Start game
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
