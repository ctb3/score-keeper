import { useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';

import { TopBar } from '../components/TopBar';
import { TOTAL_ROUNDS, handSize, wildRank } from '../game/fiveCrowns';
import { useGame, useStore } from '../store/gameStore';
import { useRoundDraft } from '../store/useRoundDraft';
import type { Game } from '../store/types';
import { EntryGrid } from './EntryGrid';
import { EntryKeypad } from './EntryKeypad';

export function EntryScreen() {
  const { gameId } = useParams();
  const game = useGame(gameId);

  if (!game) return <Navigate to="/" replace />;
  if (game.rounds.length >= TOTAL_ROUNDS) return <Navigate to={`/g/${game.id}/results`} replace />;

  return <EntryBody game={game} />;
}

/**
 * Both entry modes share this shell, the same draft, and the same save path —
 * only the input surface differs, which is the whole point of shipping two.
 */
function EntryBody({ game }: { game: Game }) {
  const navigate = useNavigate();
  const entryMode = useStore((state) => state.settings.entryMode);
  const setEntryMode = useStore((state) => state.setEntryMode);
  const [askedToConfirm, setAskedToConfirm] = useState(false);

  const draft = useRoundDraft(game);
  const { roundIndex, overCeiling, ceiling } = draft;

  // A score above the ceiling is possible but almost always a typo, so it asks
  // once. Correcting the number withdraws the question.
  const showNotice = askedToConfirm && overCeiling.length > 0;

  function save() {
    if (overCeiling.length > 0 && !askedToConfirm) {
      setAskedToConfirm(true);
      return;
    }
    draft.submit();
    const finished = game.rounds.length + 1 >= TOTAL_ROUNDS;
    navigate(finished ? `/g/${game.id}/results` : `/g/${game.id}`, { replace: true });
  }

  const notice = showNotice ? (
    <p className="notice">
      {overCeiling.join(' and ')} scored more than {ceiling} — the most a hand of{' '}
      {handSize(roundIndex)} can hold. Save again to keep it.
    </p>
  ) : null;

  const props = { game, draft, onSave: save, notice };

  return (
    <div className="app">
      <TopBar
        title={`Round ${roundIndex + 1}`}
        subtitle={
          <>
            <strong style={{ color: 'var(--gold)' }}>{wildRank(roundIndex)}s wild</strong> ·{' '}
            {handSize(roundIndex)} cards
          </>
        }
        back={`/g/${game.id}`}
        backLabel="Back to scores"
        actions={
          <div className="seg" role="group" aria-label="Score entry style">
            <button
              className="seg__btn"
              aria-pressed={entryMode === 'keypad'}
              onClick={() => setEntryMode('keypad')}
            >
              Keypad
            </button>
            <button
              className="seg__btn"
              aria-pressed={entryMode === 'grid'}
              onClick={() => setEntryMode('grid')}
            >
              Grid
            </button>
          </div>
        }
      />

      {entryMode === 'keypad' ? <EntryKeypad {...props} /> : <EntryGrid {...props} />}
    </div>
  );
}
