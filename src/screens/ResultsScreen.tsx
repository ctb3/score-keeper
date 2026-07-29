import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';

import { RoundRail } from '../components/RoundRail';
import { RoundTable } from '../components/RoundTable';
import { TopBar } from '../components/TopBar';
import { Trophy } from '../components/Trophy';
import { playerColor, standings, totals } from '../game/fiveCrowns';
import { gameName } from '../game/games';
import { cssVars } from '../lib/style';
import { useGame, useStore } from '../store/gameStore';

export function ResultsScreen() {
  const { gameId } = useParams();
  const game = useGame(gameId);
  const navigate = useNavigate();
  const playAgain = useStore((state) => state.playAgain);

  if (!game) return <Navigate to="/" replace />;
  if (game.status !== 'finished') return <Navigate to={`/g/${game.id}`} replace />;

  const table = standings(game);
  const totalByPlayer = totals(game);
  const winners = game.winnerIds
    .map((id) => game.players.find((player) => player.id === id))
    .filter((player) => player !== undefined);
  const winningScore = game.winnerIds[0] ? totalByPlayer[game.winnerIds[0]] : 0;

  function again() {
    if (!game) return;
    const id = playAgain(game.id);
    if (id) navigate(`/g/${id}`, { replace: true });
  }

  return (
    <div className="app">
      <TopBar title="Final" subtitle={`${gameName(game.type)} · lowest wins`} back="/" backLabel="All games">
        <RoundRail game={game} />
      </TopBar>

      <main className="screen">
        <div className="winner">
          <Trophy size={46} className="winner__crown" />
          <h1 className="winner__name">{winners.map((player) => player.name).join(' & ')}</h1>
          <p className="winner__score">
            {winners.length > 1 ? 'tied at' : 'won with'}{' '}
            <span className="num winner__figure">{winningScore}</span>
          </p>
        </div>

        <div className="stack">
          {table.map((row) => {
            const player = game.players.find((entry) => entry.id === row.playerId);
            const won = game.winnerIds.includes(row.playerId);

            return (
              <div
                key={row.playerId}
                className={`standing${won ? ' standing--lead' : ''}`}
                style={cssVars({ '--dot-color': playerColor(player?.seat ?? 0) })}
              >
                <span className="standing__place">{row.place}</span>
                <span className="standing__name">
                  <span className="dot" />
                  {row.name}
                </span>
                <span className="standing__total">{row.total}</span>
              </div>
            );
          })}
        </div>

        <section className="section">
          <h2 className="eyebrow">Every round · tap a score to fix it</h2>
          {/* No draft here: a finished game has no round in progress. */}
          <RoundTable game={game} />
        </section>
      </main>

      <div className="dock">
        <button className="btn btn--primary btn--block" onClick={again}>
          Play again, same players
        </button>
        <Link className="btn btn--ghost" to="/">
          Back to games
        </Link>
      </div>
    </div>
  );
}
