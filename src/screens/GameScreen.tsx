import { useState } from 'react';
import { Navigate, useParams } from 'react-router-dom';

import { CardValuesSheet } from '../components/CardValuesSheet';
import { RoundRail } from '../components/RoundRail';
import { RoundTable } from '../components/RoundTable';
import { TopBar } from '../components/TopBar';
import { Trophy } from '../components/Trophy';
import { handSize, playerColor, rankName, roundDetail, roundTitle, standings } from '../game/fiveCrowns';
import { cssVars } from '../lib/style';
import { useGame, useStore } from '../store/gameStore';
import { useRoundDraft } from '../store/useRoundDraft';
import type { Game } from '../store/types';

export function GameScreen() {
  const { gameId } = useParams();
  const game = useGame(gameId);

  if (!game) return <Navigate to="/" replace />;
  if (game.status === 'finished') return <Navigate to={`/g/${game.id}/results`} replace />;

  return <GameBody game={game} />;
}

function GameBody({ game }: { game: Game }) {
  const startDraft = useStore((state) => state.startDraft);
  const draft = useRoundDraft(game);
  const [valuesOpen, setValuesOpen] = useState(false);
  const [askedToConfirm, setAskedToConfirm] = useState(false);

  const round = game.rounds.length;
  const table = standings(game);
  const started = round > 0;

  // A score above the ceiling is possible but almost always a typo, so it asks
  // once. Correcting the number withdraws the question.
  const showNotice = askedToConfirm && draft.overCeiling.length > 0;

  function save() {
    if (draft.overCeiling.length > 0 && !askedToConfirm) {
      setAskedToConfirm(true);
      return;
    }
    setAskedToConfirm(false);
    draft.submit();
  }

  return (
    <div className="app">
      <TopBar
        title={roundTitle(round)}
        subtitle={roundDetail(round)}
        back="/"
        backLabel="All games"
        actions={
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
        }
      >
        <RoundRail game={game} />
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
                  {/* Before the first round everyone is on zero, so there is no order. */}
                  {!started ? null : leading && !sharedLead ? (
                    <Trophy size={15} className="winner__crown" />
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

        {(started || draft.isOpen) && (
          <section className="section">
            <h2 className="eyebrow">
              {draft.isOpen
                ? `Typing the ${rankName(round)} · enter moves along`
                : 'Every round · tap a score to fix it'}
            </h2>
            <RoundTable game={game} draft={draft} onSave={save} />
          </section>
        )}

        {showNotice && (
          <p className="notice">
            {draft.overCeiling.join(' and ')} scored more than {draft.ceiling} — the most a hand of{' '}
            {handSize(round)} can hold. Save again to keep it.
          </p>
        )}

        {!started && !draft.isOpen && (
          <p className="empty">When someone goes out, enter what everyone else still holds.</p>
        )}
      </main>

      <div className="dock">
        {draft.isOpen ? (
          <>
            <button className="btn btn--primary btn--block" onClick={save}>
              Save the {rankName(round)}
            </button>
            <button
              className="btn btn--ghost"
              onClick={() => {
                setAskedToConfirm(false);
                draft.cancel();
              }}
            >
              Cancel
            </button>
          </>
        ) : (
          <button
            className="btn btn--primary btn--block"
            onClick={() => startDraft(game.id, round)}
          >
            Enter the {rankName(round)}
          </button>
        )}
      </div>

      <CardValuesSheet open={valuesOpen} onClose={() => setValuesOpen(false)} />
    </div>
  );
}
