import type { CSSProperties } from 'react';

import { rulesFor } from '../game/rules';
import { playerColor } from '../game/scoring';
import { cssVars } from '../lib/style';
import type { Game } from '../store/types';

/**
 * One segment per round, marked the way the game names them — the wild rank in
 * 5 Crowns, the round number in Monikers. Played rounds carry the color of
 * whoever led at that point, so the rail doubles as a record of the lead
 * changing hands.
 */
export function RoundRail({ game }: { game: Game }) {
  const rules = rulesFor(game.type);
  const current = game.rounds.length;

  return (
    <ol
      className={`rail${rules.totalRounds <= 4 ? ' rail--short' : ''}`}
      aria-label={`Round ${Math.min(current + 1, rules.totalRounds)} of ${rules.totalRounds}`}
    >
      {Array.from({ length: rules.totalRounds }, (_, index) => {
        const played = index < current;
        const now = index === current;

        const leaderId = played ? rules.leaderAfterRound(game, index) : null;
        const leader = game.players.find((player) => player.id === leaderId);
        const title = rules.roundTitle(index);

        return (
          <li
            key={index}
            className={`rail__seg${played ? ' rail__seg--done' : ''}${now ? ' rail__seg--now' : ''}`}
            style={
              leader
                ? (cssVars({ '--seg-color': playerColor(leader.seat) }) as CSSProperties)
                : undefined
            }
            title={played ? `${title}${leader ? ` · ${leader.name} led` : ' · tied'}` : title}
          >
            <svg className="rail__mark" viewBox="0 0 8 5" fill="currentColor" aria-hidden="true">
              <path d="M4 5 0 0h8z" />
            </svg>
            <span className="rail__bar" />
            <span className="rail__rank">{rules.roundLabel(index)}</span>
          </li>
        );
      })}
    </ol>
  );
}
