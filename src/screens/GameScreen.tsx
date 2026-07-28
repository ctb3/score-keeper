import { useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';

import { CardValuesSheet } from '../components/CardValuesSheet';
import { Crown } from '../components/Crown';
import { CrownRail } from '../components/CrownRail';
import { TopBar } from '../components/TopBar';
import { handSize, playerColor, standings, wildRank } from '../game/fiveCrowns';
import { cssVars } from '../lib/style';
import { useGame, useStore } from '../store/gameStore';

export function GameScreen() {
  const { gameId } = useParams();
  const game = useGame(gameId);
  const navigate = useNavigate();
  const undoLastRound = useStore((state) => state.undoLastRound);
  const [valuesOpen, setValuesOpen] = useState(false);

  if (!game) return <Navigate to="/" replace />;
  if (game.status === 'finished') return <Navigate to={`/g/${game.id}/results`} replace />;

  const round = game.rounds.length;
  const table = standings(game);
  const started = round > 0;

  return (
    <div className="app">
      <TopBar
        title={`Round ${round + 1}`}
        subtitle={
          <>
            <strong style={{ color: 'var(--gold)' }}>{wildRank(round)}s wild</strong> ·{' '}
            {handSize(round)} cards
          </>
        }
        back="/"
        backLabel="All games"
        actions={
          <>
            <button
              className="btn btn--icon"
              onClick={() => setValuesOpen(true)}
              aria-label="Card values"
            >
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                <circle cx="10" cy="10" r="7.25" stroke="currentColor" strokeWidth="1.5" />
                <path
                  d="M8.25 7.75a1.75 1.75 0 1 1 2.4 1.63c-.4.16-.65.55-.65.98v.64"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
                <circle cx="10" cy="13.75" r="0.9" fill="currentColor" />
              </svg>
            </button>
            <Link className="btn btn--icon" to={`/g/${game.id}/history`} aria-label="Round history">
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                <path
                  d="M4 5h12M4 10h12M4 15h12"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
              </svg>
            </Link>
          </>
        }
      >
        <CrownRail game={game} />
      </TopBar>

      <main className="screen">
        <div className="stack">
          {table.map((row, index) => {
            const player = game.players.find((entry) => entry.id === row.playerId);
            const leading = started && row.place === 1;
            const sharedLead = leading && table[1]?.place === 1;

            return (
              <div
                key={row.playerId}
                className={`standing${leading ? ' standing--lead' : ''}`}
                style={cssVars({ '--dot-color': playerColor(player?.seat ?? index) })}
              >
                <span className="standing__place" aria-hidden="true">
                  {/* Before round 1 everyone is on zero, so there is no order to show. */}
                  {!started ? null : leading && !sharedLead ? (
                    <Crown size={14} className="winner__crown" />
                  ) : (
                    row.place
                  )}
                </span>
                <span className="standing__name">
                  <span className="dot" />
                  {row.name}
                </span>
                <span className="standing__scores">
                  <span className="standing__delta">
                    {row.lastDelta === null ? '' : `+${row.lastDelta}`}
                  </span>
                  <span className="standing__total">{row.total}</span>
                </span>
              </div>
            );
          })}
        </div>

        {!started && (
          <p className="empty">When someone goes out, enter what everyone else still holds.</p>
        )}
      </main>

      <div className="dock">
        <button
          className="btn btn--primary btn--block"
          onClick={() => navigate(`/g/${game.id}/enter`)}
        >
          Enter round {round + 1}
        </button>
        {started && (
          <button className="btn btn--ghost" onClick={() => undoLastRound(game.id)}>
            Undo round {round}
          </button>
        )}
      </div>

      <CardValuesSheet open={valuesOpen} onClose={() => setValuesOpen(false)} />
    </div>
  );
}
