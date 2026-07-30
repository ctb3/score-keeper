import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';

import { RoundRail } from '../components/RoundRail';
import { RoundTable } from '../components/RoundTable';
import { TopBar } from '../components/TopBar';
import { Trophy } from '../components/Trophy';
import { gameName } from '../game/games';
import { rulesFor, winsBy } from '../game/rules';
import { playerColor } from '../game/scoring';
import { cssVars } from '../lib/style';
import { useGame, useStore } from '../store/gameStore';

export function ResultsScreen() {
  const { gameId } = useParams();
  const game = useGame(gameId);
  const navigate = useNavigate();
  const playAgain = useStore((state) => state.playAgain);

  if (!game) return <Navigate to="/" replace />;
  if (game.status !== 'finished') return <Navigate to={`/g/${game.id}`} replace />;

  const rules = rulesFor(game.type);
  const table = rules.standings(game);
  const totalByPlayer = rules.totals(game);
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
      <TopBar
        title="Final"
        subtitle={`${gameName(game.type)} · ${winsBy(rules)}`}
        back="/"
        backLabel="All Games"
      >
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
                  {player?.members?.length ? (
                    <span className="standing__members">{player.members.join(', ')}</span>
                  ) : null}
                </span>
                <span className="standing__total">{row.total}</span>
              </div>
            );
          })}
        </div>

        <RoundTable game={game} />
      </main>

      <div className="dock">
        <button className="btn btn--primary btn--block" onClick={again}>
          Play Again, Same {rules.entity.many}
        </button>
        <Link className="btn btn--ghost" to="/">
          Back to Games
        </Link>
      </div>
    </div>
  );
}
