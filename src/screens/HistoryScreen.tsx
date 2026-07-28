import { useState } from 'react';
import { Navigate, useParams } from 'react-router-dom';

import { TopBar } from '../components/TopBar';
import { playerColor, totals, wildRank } from '../game/fiveCrowns';
import { cssVars } from '../lib/style';
import { useGame, useStore } from '../store/gameStore';

interface Cell {
  roundIndex: number;
  playerId: string;
}

export function HistoryScreen() {
  const { gameId } = useParams();
  const game = useGame(gameId);
  const editRound = useStore((state) => state.editRound);

  const [editing, setEditing] = useState<Cell | null>(null);
  const [value, setValue] = useState('');

  if (!game) return <Navigate to="/" replace />;

  const runningTotals = totals(game);
  const back = game.status === 'finished' ? `/g/${game.id}/results` : `/g/${game.id}`;

  function open(cell: Cell, current: number) {
    setEditing(cell);
    setValue(String(current));
  }

  function commit() {
    if (!game || !editing) return;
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
    <div className="app">
      <TopBar
        title="Rounds"
        subtitle={game.rounds.length === 0 ? 'Nothing played yet' : 'Tap a score to correct it'}
        back={back}
        backLabel="Back to scores"
      />

      <main className="screen">
        {game.rounds.length === 0 ? (
          <p className="empty">Scores appear here as rounds are played.</p>
        ) : (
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
                          className={isEditing ? 'htable__edit' : undefined}
                          onClick={() =>
                            !isEditing && open({ roundIndex, playerId: player.id }, score)
                          }
                        >
                          {isEditing ? (
                            <input
                              className="htable__input"
                              value={value}
                              autoFocus
                              inputMode="numeric"
                              pattern="[0-9]*"
                              aria-label={`${player.name}, round ${roundIndex + 1}`}
                              onChange={(event) =>
                                setValue(event.target.value.replace(/\D/g, '').slice(0, 4))
                              }
                              onBlur={commit}
                              onKeyDown={(event) => {
                                if (event.key === 'Enter') event.currentTarget.blur();
                                if (event.key === 'Escape') setEditing(null);
                              }}
                            />
                          ) : (
                            score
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
        )}
      </main>
    </div>
  );
}
