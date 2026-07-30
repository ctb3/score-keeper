import { useState } from 'react';
import { Navigate, useParams } from 'react-router-dom';

import { HelpSheet } from '../components/HelpSheet';
import { RoundRail } from '../components/RoundRail';
import { RoundTable } from '../components/RoundTable';
import { TopBar } from '../components/TopBar';
import { Trophy } from '../components/Trophy';
import { TurnTimer } from '../components/TurnTimer';
import { rulesFor } from '../game/rules';
import { playerColor } from '../game/scoring';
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
  const rules = rulesFor(game.type);
  const startDraft = useStore((state) => state.startDraft);
  const draft = useRoundDraft(game);
  const [helpOpen, setHelpOpen] = useState(false);
  const [askedToConfirm, setAskedToConfirm] = useState(false);

  const round = game.rounds.length;
  const table = rules.standings(game);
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
        title={rules.roundTitle(round)}
        subtitle={rules.roundDetail(round)}
        back="/"
        backLabel="All Games"
        actions={
          <button
            className="btn btn--icon"
            onClick={() => setHelpOpen(true)}
            aria-label={rules.help.title}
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
        {rules.timer && <TurnTimer />}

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
                  {player?.members?.length ? (
                    <span className="standing__members">{player.members.join(', ')}</span>
                  ) : null}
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
          <RoundTable game={game} draft={draft} onSave={save} />
        )}

        {showNotice && (
          <p className="notice">
            {draft.overCeiling.join(' and ')} scored more than {draft.ceiling} —{' '}
            {rules.ceiling?.reason(round)}. Save again to keep it.
          </p>
        )}

        {!started && !draft.isOpen && <p className="empty">{rules.emptyHint}</p>}
      </main>

      <div className="dock">
        {draft.isOpen ? (
          <>
            <button className="btn btn--primary btn--block" onClick={save}>
              Save {rules.roundName(round)}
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
            Enter {rules.roundName(round)}
          </button>
        )}
      </div>

      <HelpSheet help={rules.help} open={helpOpen} onClose={() => setHelpOpen(false)} />
    </div>
  );
}
