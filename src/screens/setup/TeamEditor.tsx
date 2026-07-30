import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';

import { TrashIcon } from '../../components/TrashIcon';
import { playerColor } from '../../game/scoring';
import { cssVars } from '../../lib/style';

const MIN_TEAMS = 2;

export interface Team {
  name: string;
  members: string[];
}

export const emptyTeams = (): Team[] => [
  { name: '', members: [''] },
  { name: '', members: [''] },
];

/** Where the keyboard should land once the next render is in: a cell address. */
type Cell = { team: number; member: number | 'name' };
const key = (cell: Cell) => `${cell.team}:${cell.member}`;

/**
 * Teams, each with the people on it. The team is what gets scored — the members
 * are there so the card on screen matches the huddle at the table, which is why
 * they can be left blank without stopping the game.
 */
export function TeamEditor({
  teams,
  onChange,
}: {
  teams: Team[];
  onChange: (teams: Team[]) => void;
}) {
  const inputs = useRef<Record<string, HTMLInputElement | null>>({});
  const [focusCell, setFocusCell] = useState<Cell | null>(null);

  // Window-free, but the same trick as the roster: handlers read the live value.
  const teamsRef = useRef(teams);
  teamsRef.current = teams;

  useEffect(() => {
    if (!focusCell) return;
    inputs.current[key(focusCell)]?.focus();
    setFocusCell(null);
  }, [focusCell]);

  const label = (index: number) => teams[index]?.name.trim() || `Team ${index + 1}`;

  function editTeam(index: number, patch: Partial<Team>) {
    onChange(teamsRef.current.map((team, i) => (i === index ? { ...team, ...patch } : team)));
  }

  function setMember(teamIndex: number, memberIndex: number, value: string) {
    const team = teamsRef.current[teamIndex];
    if (!team) return;
    editTeam(teamIndex, {
      members: team.members.map((member, i) => (i === memberIndex ? value : member)),
    });
  }

  function addMember(teamIndex: number) {
    const team = teamsRef.current[teamIndex];
    if (!team) return;
    editTeam(teamIndex, { members: [...team.members, ''] });
    setFocusCell({ team: teamIndex, member: team.members.length });
  }

  function removeMember(teamIndex: number, memberIndex: number) {
    const team = teamsRef.current[teamIndex];
    if (!team) return;
    editTeam(teamIndex, { members: team.members.filter((_, i) => i !== memberIndex) });
  }

  function addTeam() {
    onChange([...teamsRef.current, { name: '', members: [''] }]);
    setFocusCell({ team: teamsRef.current.length, member: 'name' });
  }

  function removeTeam(index: number) {
    const current = teamsRef.current;
    if (current.length <= MIN_TEAMS) return;
    onChange(current.filter((_, i) => i !== index));
  }

  /** Enter off the team name drops into its first player. */
  function onTeamNameKeyDown(event: KeyboardEvent<HTMLInputElement>, teamIndex: number) {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    setFocusCell({ team: teamIndex, member: 0 });
  }

  /**
   * Enter walks down a team's players, adding one from a named last row — the
   * same bargain the flat roster makes, so a team can be typed in one run.
   */
  function onMemberKeyDown(
    event: KeyboardEvent<HTMLInputElement>,
    teamIndex: number,
    memberIndex: number,
  ) {
    if (event.key !== 'Enter') return;
    event.preventDefault();

    const team = teams[teamIndex];
    if (!team) return;

    if (memberIndex < team.members.length - 1) {
      setFocusCell({ team: teamIndex, member: memberIndex + 1 });
      return;
    }

    if (team.members[memberIndex]?.trim()) addMember(teamIndex);
    else event.currentTarget.blur();
  }

  return (
    <section className="section">
      <h2 className="eyebrow">Teams</h2>

      <div className="teams">
        {teams.map((team, teamIndex) => (
          <div
            className="team"
            key={teamIndex}
            style={cssVars({ '--dot-color': playerColor(teamIndex) })}
          >
            <div className="team__head">
              <span className="dot" />
              <input
                ref={(element) => {
                  inputs.current[key({ team: teamIndex, member: 'name' })] = element;
                }}
                className="team__name"
                value={team.name}
                onChange={(event) => editTeam(teamIndex, { name: event.target.value })}
                onKeyDown={(event) => onTeamNameKeyDown(event, teamIndex)}
                placeholder={`Team ${teamIndex + 1}`}
                aria-label={`Team ${teamIndex + 1} name`}
                autoComplete="off"
                autoCapitalize="words"
                enterKeyHint="next"
              />
              <button
                className="btn btn--icon"
                onClick={() => removeTeam(teamIndex)}
                disabled={teams.length <= MIN_TEAMS}
                aria-label={`Remove ${label(teamIndex)}`}
              >
                <TrashIcon size={17} />
              </button>
            </div>

            <div className="team__members">
              {team.members.map((member, memberIndex) => (
                <div className="team__member" key={memberIndex}>
                  <input
                    ref={(element) => {
                      inputs.current[key({ team: teamIndex, member: memberIndex })] = element;
                    }}
                    className="team__memberinput"
                    value={member}
                    onChange={(event) => setMember(teamIndex, memberIndex, event.target.value)}
                    onKeyDown={(event) => onMemberKeyDown(event, teamIndex, memberIndex)}
                    placeholder="Add a name"
                    aria-label={`Player ${memberIndex + 1} on ${label(teamIndex)}`}
                    autoComplete="off"
                    autoCapitalize="words"
                    enterKeyHint={
                      memberIndex === team.members.length - 1 && !member.trim() ? 'done' : 'next'
                    }
                  />
                  <button
                    className="btn btn--icon"
                    onClick={() => removeMember(teamIndex, memberIndex)}
                    disabled={team.members.length <= 1}
                    aria-label={`Remove ${member || `player ${memberIndex + 1}`} from ${label(
                      teamIndex,
                    )}`}
                  >
                    <TrashIcon size={15} />
                  </button>
                </div>
              ))}
            </div>

            <button className="btn btn--block btn--quiet" onClick={() => addMember(teamIndex)}>
              Add Player
            </button>
          </div>
        ))}
      </div>

      <button className="btn btn--block" onClick={addTeam}>
        Add Team
      </button>
    </section>
  );
}
