import { useEffect, useRef, useState } from 'react';

import { rulesFor } from '../game/rules';
import { playerColor } from '../game/scoring';
import { cssVars } from '../lib/style';
import { useStore } from '../store/gameStore';
import type { useRoundDraft } from '../store/useRoundDraft';
import type { Game } from '../store/types';

interface Cell {
  roundIndex: number;
  playerId: string;
}

/**
 * Every round, always on screen. Scores are typed straight into it — the round
 * in progress is just the last row — and any earlier score is edited in place
 * by tapping it. Totals, standings and the rail all recompute from the rounds,
 * so a correction ripples out on its own.
 */
export function RoundTable({
  game,
  draft,
  onSave,
}: {
  game: Game;
  draft?: ReturnType<typeof useRoundDraft>;
  onSave?: () => void;
}) {
  const rules = rulesFor(game.type);
  const editRound = useStore((state) => state.editRound);
  const [editing, setEditing] = useState<Cell | null>(null);
  const [value, setValue] = useState('');

  const entryInputs = useRef<(HTMLInputElement | null)[]>([]);
  const entering = draft?.isOpen ?? false;

  // Opening a round puts the cursor in the first player's cell, centered so the
  // phone keyboard doesn't come up over the row.
  useEffect(() => {
    const first = entryInputs.current[0];
    if (!entering || !first) return;
    first.focus();
    // Optional: jsdom has no layout, so it doesn't implement this.
    first.scrollIntoView?.({ block: 'center' });
  }, [entering]);

  if (game.rounds.length === 0 && !entering) return null;

  const runningTotals = rules.totals(game);

  // There is no visible heading, so the table names itself for screen readers
  // and carries the cue that its scores can be edited.
  const caption =
    entering && draft
      ? `Every round. Typing ${rules.roundName(draft.roundIndex)} — enter moves to the next ${rules.entity.one.toLowerCase()}.`
      : 'Every round. Tap a score to correct it.';

  function open(cell: Cell, current: number) {
    setEditing(cell);
    setValue(String(current));
  }

  function commit() {
    if (!editing) return;
    const round = game.rounds[editing.roundIndex];
    if (round) {
      const parsed = Number.parseInt(value, 10);
      editRound(game.id, editing.roundIndex, {
        ...round.scores,
        [editing.playerId]: Number.isNaN(parsed) ? 0 : parsed,
      });
    }
    setEditing(null);
  }

  /** Enter walks the row; from the last cell it saves the round. */
  function advance(index: number) {
    const next = entryInputs.current[index + 1];
    if (next) {
      next.focus();
      next.select();
      return;
    }
    entryInputs.current[index]?.blur();
    onSave?.();
  }

  return (
    <div className="tablewrap">
      <table className="htable">
        <caption className="visually-hidden">{caption}</caption>
        <thead>
          <tr>
            <th className="htable__rank" scope="col">
              {rules.roundColumnLabel}
            </th>
            {game.players.map((player) => (
              <th key={player.id} scope="col">
                <span
                  className="dot"
                  style={cssVars({ '--dot-color': playerColor(player.seat) })}
                />{' '}
                {player.name}
              </th>
            ))}
          </tr>
        </thead>

        <tbody>
          {game.rounds.map((round, roundIndex) => (
            <tr key={roundIndex}>
              <th className="htable__rank" scope="row">
                {rules.roundLabel(roundIndex)}
              </th>
              {game.players.map((player) => {
                const score = round.scores[player.id] ?? 0;
                const isEditing =
                  editing?.roundIndex === roundIndex && editing.playerId === player.id;

                return (
                  <td
                    key={player.id}
                    className={`htable__cell${isEditing ? ' htable__cell--editing' : ''}`}
                    onClick={() => !isEditing && open({ roundIndex, playerId: player.id }, score)}
                  >
                    {/* The score stays in the flow while editing, hidden but still
                        setting the column width, so nothing shifts under the input. */}
                    <span className="htable__value">{score}</span>
                    {isEditing && (
                      <input
                        className="htable__input"
                        value={value}
                        autoFocus
                        inputMode="numeric"
                        pattern="[0-9]*"
                        aria-label={`${player.name}, ${rules.roundName(roundIndex)}`}
                        onChange={(event) =>
                          setValue(event.target.value.replace(/\D/g, '').slice(0, 4))
                        }
                        onFocus={(event) => event.target.select()}
                        onBlur={commit}
                        onKeyDown={(event) => {
                          if (event.key === 'Enter') event.currentTarget.blur();
                          if (event.key === 'Escape') setEditing(null);
                        }}
                      />
                    )}
                  </td>
                );
              })}
            </tr>
          ))}

          {entering && draft && (
            <tr className="htable__entry">
              <th className="htable__rank" scope="row">
                {rules.roundLabel(draft.roundIndex)}
              </th>
              {game.players.map((player, index) => (
                <td key={player.id} className="htable__cell">
                  <span className="htable__value" aria-hidden="true">
                    0
                  </span>
                  <input
                    ref={(element) => {
                      entryInputs.current[index] = element;
                    }}
                    className="htable__input htable__input--entry"
                    value={draft.values[player.id] ?? ''}
                    inputMode="numeric"
                    pattern="[0-9]*"
                    placeholder="0"
                    enterKeyHint={index === game.players.length - 1 ? 'done' : 'next'}
                    aria-label={`${player.name}, ${rules.roundName(draft.roundIndex)}`}
                    onChange={(event) =>
                      draft.setValue(player.id, event.target.value.replace(/\D/g, '').slice(0, 4))
                    }
                    onFocus={(event) => event.target.select()}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') {
                        event.preventDefault();
                        advance(index);
                      }
                    }}
                  />
                </td>
              ))}
            </tr>
          )}
        </tbody>

        <tfoot>
          <tr>
            <th className="htable__rank" scope="row">
              Total
            </th>
            {game.players.map((player) => (
              <td key={player.id}>{runningTotals[player.id] ?? 0}</td>
            ))}
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
