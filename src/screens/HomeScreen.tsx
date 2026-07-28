import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { TrashIcon } from '../components/TrashIcon';
import { Trophy } from '../components/Trophy';
import { rankName, standings, totals } from '../game/fiveCrowns';
import { gameName } from '../game/games';
import { useGameLists, useStore } from '../store/gameStore';
import type { Game } from '../store/types';

export function HomeScreen() {
  const { active, finished } = useGameLists();
  const navigate = useNavigate();

  return (
    <div className="app">
      <main className="screen">
        <div className="hero">
          <Trophy size={34} className="hero__mark" />
          <h1 className="hero__title">
            Score
            <br />
            Keeper
          </h1>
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
      <Link className="gamecard__body" to={to}>
        <span className="gamecard__names">
          {game.players.map((player) => player.name).join(', ')}
        </span>
        <span className="gamecard__meta">{describe(game)}</span>
      </Link>
      <span className="gamecard__date">{formatDate(game.updatedAt)}</span>
      <button
        className="btn btn--icon"
        onClick={() => setConfirming(true)}
        aria-label={`Delete game with ${game.players.map((player) => player.name).join(', ')}`}
      >
        <TrashIcon />
      </button>
    </div>
  );
}

function describe(game: Game): string {
  const label = gameName(game.type);

  if (game.status === 'finished') {
    const totalByPlayer = totals(game);
    const winners = game.winnerIds
      .map((id) => game.players.find((player) => player.id === id)?.name)
      .filter(Boolean);
    const score = game.winnerIds[0] ? totalByPlayer[game.winnerIds[0]] : undefined;

    if (winners.length > 1) return `${label} · ${winners.join(' & ')} tied · ${score}`;
    return `${label} · ${winners[0] ?? 'Nobody'} won · ${score}`;
  }

  if (game.rounds.length === 0) return `${label} · not started`;

  const leader = standings(game)[0];
  return `${label} · on the ${rankName(game.rounds.length)} · ${leader?.name} leads`;
}

/** Recent games get a word; older ones get a date. */
function formatDate(timestamp: number): string {
  const when = new Date(timestamp);
  const today = new Date();
  const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();

  if (sameDay(when, today)) return 'Today';

  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  if (sameDay(when, yesterday)) return 'Yesterday';

  return when.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    ...(when.getFullYear() === today.getFullYear() ? {} : { year: 'numeric' }),
  });
}
