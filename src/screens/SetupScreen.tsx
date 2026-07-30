import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { TopBar } from '../components/TopBar';
import { DEFAULT_GAME_TYPE, GAMES, type GameTypeId } from '../game/games';
import { rulesFor } from '../game/rules';
import { useStore, type RosterEntry } from '../store/gameStore';
import { RosterEditor } from './setup/RosterEditor';
import { TeamEditor, emptyTeams, type Team } from './setup/TeamEditor';

const MIN_ENTRIES = 2;

export function SetupScreen() {
  const navigate = useNavigate();
  const createGame = useStore((state) => state.createGame);
  const recentNames = useStore((state) => state.recentNames);

  const [type, setType] = useState<GameTypeId>(DEFAULT_GAME_TYPE);
  const [names, setNames] = useState<string[]>(['', '']);
  const [teams, setTeams] = useState<Team[]>(emptyTeams);

  const rules = rulesFor(type);

  /**
   * What the game will actually be started with. Blank rows are simply dropped,
   * so an extra tap on Add Player or Add Team costs nothing — and a team with
   * players but no name of its own gets numbered rather than nagged about.
   */
  const roster: RosterEntry[] = rules.teams
    ? teams
        .map((team) => ({
          name: team.name.trim(),
          members: team.members.map((member) => member.trim()).filter(Boolean),
        }))
        .filter((team) => team.name || team.members.length > 0)
        .map((team, index) => ({ ...team, name: team.name || `Team ${index + 1}` }))
    : names.map((name) => name.trim()).filter(Boolean).map((name) => ({ name }));

  const canStart = roster.length >= MIN_ENTRIES;

  // Names from past games that aren't already at the table.
  const suggestions = recentNames.filter(
    (name) => !names.some((entry) => entry.trim().toLowerCase() === name.toLowerCase()),
  );

  function start() {
    if (!canStart) return;
    navigate(`/g/${createGame(roster, type)}`, { replace: true });
  }

  return (
    <div className="app">
      <TopBar title="New Game" back="/" />

      <main className="screen">
        <section className="section">
          <label className="field">
            <span className="eyebrow">Game</span>
            <select
              className="field__select"
              value={type}
              onChange={(event) => setType(event.target.value as GameTypeId)}
            >
              {GAMES.map((game) => (
                <option key={game.id} value={game.id}>
                  {game.name}
                </option>
              ))}
            </select>
          </label>
          <p className="field__hint">{GAMES.find((game) => game.id === type)?.tagline}</p>
        </section>

        {rules.teams ? (
          <TeamEditor teams={teams} onChange={setTeams} />
        ) : (
          <RosterEditor names={names} onChange={setNames} suggestions={suggestions} />
        )}
      </main>

      <div className="dock">
        <button className="btn btn--primary btn--block" onClick={start} disabled={!canStart}>
          Start Game
        </button>
        {!canStart && (
          <p className="dock__hint">
            Name at least two {rules.entity.many.toLowerCase()} to start.
          </p>
        )}
      </div>
    </div>
  );
}
