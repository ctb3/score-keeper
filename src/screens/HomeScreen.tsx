import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { TOTAL_ROUNDS, playerColor, standings, totals } from '../game/fiveCrowns';
import { cssVars } from '../lib/style';
import { useGameLists, useStore } from '../store/gameStore';
import type { Game } from '../store/types';

const SUITS = [
  { glyph: '♠', color: 'var(--p-4)' },
  { glyph: '♦', color: 'var(--p-2)' },
  { glyph: '♣', color: 'var(--p-3)' },
  { glyph: '♥', color: 'var(--p-1)' },
  { glyph: '★', color: 'var(--gold)' },
];

export function HomeScreen() {
  const { active, finished } = useGameLists();
  const navigate = useNavigate();

  return (
    <div className="app">
      <main className="screen">
        <div className="hero">
          <div className="hero__suits" aria-hidden="true">
            {SUITS.map((suit) => (
              <span key={suit.glyph} style={{ color: suit.color }}>
                {suit.glyph}
              </span>
            ))}
          </div>
          <h1 className="hero__title">
            Score
            <br />
            Keeper
          </h1>
          <p className="eyebrow">5 Crowns · 11 rounds · lowest wins</p>
        </div>

        {active.length > 0 && (
          <section className="section">
            <h2 className="eyebrow">In progress</h2>
            <div className="stack">
              {active.map((game) => (
                <GameCard key={game.id} game={game} />
              ))}
            </div>
          </section>
        )}

        {finished.length > 0 && (
          <section className="section">
            <h2 className="eyebrow">Finished</h2>
            <div className="stack">
              {finished.map((game) => (
                <GameCard key={game.id} game={game} />
              ))}
            </div>
          </section>
        )}

        {active.length === 0 && finished.length === 0 && (
          <p className="empty">No games yet. Deal three cards and start one.</p>
        )}
      </main>

      <div className="dock">
        <button className="btn btn--primary btn--block" onClick={() => navigate('/new')}>
          New game
        </button>
      </div>
    </div>
  );
}

function GameCard({ game }: { game: Game }) {
  const [confirming, setConfirming] = useState(false);
  const deleteGame = useStore((state) => state.deleteGame);

  if (confirming) {
    return (
      <div className="gamecard">
        <div className="gamecard__body">
          <span className="gamecard__names">Delete this game?</span>
          <span className="gamecard__meta">{describe(game)}</span>
        </div>
        <button className="btn btn--ghost" onClick={() => setConfirming(false)}>
          Cancel
        </button>
        <button className="btn btn--danger" onClick={() => deleteGame(game.id)}>
          Delete
        </button>
      </div>
    );
  }

  const to = game.status === 'finished' ? `/g/${game.id}/results` : `/g/${game.id}`;

  return (
    <div className="gamecard">
      <div className="dots" aria-hidden="true">
        {game.players.map((player) => (
          <span
            key={player.id}
            className="dot"
            style={cssVars({ '--dot-color': playerColor(player.seat) })}
          />
        ))}
      </div>
      <Link className="gamecard__body" to={to}>
        <span className="gamecard__names">
          {game.players.map((player) => player.name).join(', ')}
        </span>
        <span className="gamecard__meta">{describe(game)}</span>
      </Link>
      <button
        className="btn btn--icon"
        onClick={() => setConfirming(true)}
        aria-label={`Delete game with ${game.players.map((player) => player.name).join(', ')}`}
      >
        <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
          <path
            d="M3.5 5h11M7 5V3.5h4V5m-6 0 .6 9h6.8l.6-9"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>
    </div>
  );
}

function describe(game: Game): string {
  if (game.status === 'finished') {
    const totalByPlayer = totals(game);
    const winners = game.winnerIds
      .map((id) => game.players.find((player) => player.id === id)?.name)
      .filter(Boolean);
    const score = game.winnerIds[0] ? totalByPlayer[game.winnerIds[0]] : undefined;

    if (winners.length > 1) return `${winners.join(' & ')} tied · ${score}`;
    return `${winners[0] ?? 'Nobody'} won · ${score}`;
  }

  if (game.rounds.length === 0) return `Not started · ${game.players.length} players`;

  const leader = standings(game)[0];
  return `Round ${game.rounds.length + 1} of ${TOTAL_ROUNDS} · ${leader?.name} leads`;
}
