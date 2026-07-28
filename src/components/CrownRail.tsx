import type { CSSProperties } from 'react';

import { TOTAL_ROUNDS, WILD_RANKS, leaderAfterRound, playerColor } from '../game/fiveCrowns';
import type { Game } from '../store/types';
import { Crown } from './Crown';

/**
 * Eleven segments, one per round, labelled with that round's wild rank. The
 * current round wears the crown in gold; played rounds carry the color of
 * whoever led at that point, so the rail doubles as a record of the lead
 * changing hands.
 */
export function CrownRail({ game }: { game: Game }) {
  const current = game.rounds.length;

  return (
    <ol className="rail" aria-label={`Round ${Math.min(current + 1, TOTAL_ROUNDS)} of ${TOTAL_ROUNDS}`}>
      {WILD_RANKS.map((rank, index) => {
        const played = index < current;
        const now = index === current;

        const leaderId = played ? leaderAfterRound(game, index) : null;
        const leader = game.players.find((player) => player.id === leaderId);

        return (
          <li
            key={rank}
            className={`rail__seg${played ? ' rail__seg--done' : ''}${now ? ' rail__seg--now' : ''}`}
            style={leader ? ({ '--seg-color': playerColor(leader.seat) } as CSSProperties) : undefined}
            title={
              played
                ? `Round ${index + 1} · ${rank}s wild${leader ? ` · ${leader.name} led` : ' · tied'}`
                : `Round ${index + 1} · ${rank}s wild`
            }
          >
            <Crown size={11} className="rail__crown" />
            <span className="rail__bar" />
            <span className="rail__rank">{rank}</span>
          </li>
        );
      })}
    </ol>
  );
}
