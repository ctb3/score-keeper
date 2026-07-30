import { fiveCrowns } from './fiveCrowns';
import type { GameTypeId } from './games';
import { monikers } from './monikers';
import type { Direction, Scoring } from './scoring';

/**
 * Everything a screen needs to know about the game in front of it: how many
 * rounds it runs, what to call them, how to score them, and what to call the
 * people playing. Screens read this and nothing else, so adding a game never
 * means editing a screen.
 */
export interface GameRules extends Scoring {
  id: GameTypeId;
  totalRounds: number;
  direction: Direction;

  /** What a row of the roster is called: a player, or a team. */
  entity: { one: string; many: string };
  /** True when setup collects teams with their own members, not a flat roster. */
  teams: boolean;
  /** True when the game screen carries a turn timer. */
  timer: boolean;

  /** The mark on the rail and in the table's row head: '5', 'K' | '1', '2', '3'. */
  roundLabel(roundIndex: number): string;
  /** What players call the round, as it reads mid-sentence: 'the 5s' | 'Round 2'. */
  roundName(roundIndex: number): string;
  /** The headline: '5s wild' | 'One Word'. */
  roundTitle(roundIndex: number): string;
  /** The supporting line: '5 cards · round 3 of 11' | 'round 2 of 3'. */
  roundDetail(roundIndex: number): string;

  /** The head above the round marks: 'Wild' | 'Round'. */
  roundColumnLabel: string;
  /** Shown on the game screen before the first round is entered. */
  emptyHint: string;
  /**
   * The soft ceiling on one round's score. A number above it is possible but
   * almost always a typo, so entry asks once and says why. Omitted by games with
   * no plausible maximum — then nothing is ever queried.
   */
  ceiling?: {
    max(roundIndex: number): number;
    /** Why that is the ceiling: 'the most a hand of 5 can hold'. */
    reason(roundIndex: number): string;
  };

  /** The reference sheet behind the '?' in the top bar. */
  help: {
    title: string;
    intro: string;
    /** 'grid' packs short values into tiles; 'prose' stacks them for sentences. */
    layout: 'grid' | 'prose';
    rows: { label: string; value: string }[];
    footnote?: string;
  };
}

const RULES: Record<GameTypeId, GameRules> = {
  'five-crowns': fiveCrowns,
  monikers,
};

export function rulesFor(type: GameTypeId): GameRules {
  return RULES[type];
}

/** How the winner is decided, for a subtitle: 'lowest wins' | 'highest wins'. */
export function winsBy(rules: GameRules): string {
  return rules.direction === 'low' ? 'lowest wins' : 'highest wins';
}
