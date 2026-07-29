import { useState } from 'react';

import { playerColor, totals, wildRank } from '../game/fiveCrowns';
import { cssVars } from '../lib/style';
import { useStore } from '../store/gameStore';
import type { Game } from '../store/types';

interface Cell {
  roundIndex: number;
  playerId: string;
}

/**
 * Every round entered so far, always on screen rather than a page away. Tapping
 * a score edits it in place; totals, standings and the rail all recompute from
 * the rounds, so a correction ripples out on its own.
 */
export function RoundTable({ game }: { game: Game }) {
  const editRound = useStore((state) => state.editRound);
  const [editing, setEditing] = useState<Cell | null>(null);
  const [value, setValue] = useState('');

  if (game.rounds.length === 0) return null;

  const runningTotals = totals(game);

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

  return (
    <div className="tablewrap">
      <table className="htable">
        <thead>
          <tr>
            <th className="htable__rank" scope="col">
              Wild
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
                {wildRank(roundIndex)}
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
                        aria-label={`${player.name}, the ${wildRank(roundIndex)}s`}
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
