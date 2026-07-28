import type { CSSProperties } from 'react';

import { TOTAL_ROUNDS, WILD_RANKS, leaderAfterRound, playerColor } from '../game/fiveCrowns';
import { cssVars } from '../lib/style';
import type { Game } from '../store/types';

/**
 * Eleven segments, one per round, labelled by that round's wild rank — the name
 * players actually use. Played rounds carry the color of whoever led at that
 * point, so the rail doubles as a record of the lead changing hands.
 */
export function RoundRail({ game }: { game: Game }) {
  const current = game.rounds.length;

  return (
    <ol
      className="rail"
      aria-label={`Round ${Math.min(current + 1, TOTAL_ROUNDS)} of ${TOTAL_ROUNDS}`}
    >
      {WILD_RANKS.map((rank, index) => {
        const played = index < current;
        const now = index === current;

        const leaderId = played ? leaderAfterRound(game, index) : null;
        const leader = game.players.find((player) => player.id === leaderId);

        return (
          <li
            key={rank}
            className={`rail__seg${played ? ' rail__seg--done' : ''}${now ? ' rail__seg--now' : ''}`}
            style={
              leader
                ? (cssVars({ '--seg-color': playerColor(leader.seat) }) as CSSProperties)
                : undefined
            }
            title={
              played
                ? `The ${rank}s${leader ? ` · ${leader.name} led` : ' · tied'}`
                : `The ${rank}s`
            }
          >
            <svg className="rail__mark" viewBox="0 0 8 5" fill="currentColor" aria-hidden="true">
              <path d="M4 5 0 0h8z" />
            </svg>
            <span className="rail__bar" />
            <span className="rail__rank">{rank}</span>
          </li>
        );
      })}
    </ol>
  );
}
