import type { GameRules } from './rules';
import { makeScoring } from './scoring';

/**
 * 5 Crowns: eleven rounds. Round n deals n+2 cards, and the rank matching the
 * hand size is wild for that round — so round 1 deals 3 cards with 3s wild, and
 * round 11 deals 13 cards with Kings wild. Jokers are always wild.
 *
 * At the end of a round each player scores the cards left in their hand; the
 * player who went out has none, so they score 0. Lowest total after eleven
 * rounds wins.
 */

export const TOTAL_ROUNDS = 11;

export const WILD_RANKS = ['3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'] as const;

export type Rank = (typeof WILD_RANKS)[number];

export const CARD_VALUES: Record<Rank | 'Joker', number> = {
  '3': 3,
  '4': 4,
  '5': 5,
  '6': 6,
  '7': 7,
  '8': 8,
  '9': 9,
  '10': 10,
  J: 11,
  Q: 12,
  K: 13,
  Joker: 50,
};

const JOKER_VALUE = CARD_VALUES.Joker;

/** Cards dealt in a round. Round 0 deals 3, round 10 deals 13. */
export function handSize(roundIndex: number): number {
  return roundIndex + 3;
}

/** The wild rank for a round, which is always the rank matching the hand size. */
export function wildRank(roundIndex: number): Rank {
  const rank = WILD_RANKS[roundIndex];
  if (!rank) throw new RangeError(`No round ${roundIndex} in 5 Crowns`);
  return rank;
}

const RANK_NAMES: Partial<Record<Rank, string>> = { J: 'Jacks', Q: 'Queens', K: 'Kings' };

/**
 * What players actually call a round: "the 5s", "the Jacks". Counting rounds
 * instead ("round 3") is a constant translation step at the table, because
 * round 3 is the one with 5s wild.
 */
export function rankName(roundIndex: number): string {
  return RANK_NAMES[wildRank(roundIndex)] ?? `${wildRank(roundIndex)}s`;
}

/** Headline for a round: "5s wild". */
export function roundTitle(roundIndex: number): string {
  return `${rankName(roundIndex)} wild`;
}

/** The supporting line, where the count still earns its place: how much is left. */
export function roundDetail(roundIndex: number): string {
  return `${handSize(roundIndex)} cards · round ${roundIndex + 1} of ${TOTAL_ROUNDS}`;
}

/**
 * The worst hand physically possible: every card a joker. Used as a soft ceiling
 * that asks the player to confirm rather than blocking the entry.
 */
export function maxPlausibleScore(roundIndex: number): number {
  return handSize(roundIndex) * JOKER_VALUE;
}

export function isValidScore(value: number): boolean {
  return Number.isInteger(value) && value >= 0;
}

/* The shared arithmetic, settled for eleven rounds where the low total wins. */
const scoring = makeScoring({ totalRounds: TOTAL_ROUNDS, direction: 'low' });

export const { currentRoundIndex, isComplete, totals, standings, leaderAfterRound, winnerIds } =
  scoring;

export { playerColor } from './scoring';
export type { Standing } from './scoring';

export const fiveCrowns: GameRules = {
  ...scoring,
  id: 'five-crowns',
  totalRounds: TOTAL_ROUNDS,
  direction: 'low',
  entity: { one: 'Player', many: 'Players' },
  teams: false,
  timer: false,

  roundLabel: wildRank,
  roundName: (roundIndex) => `the ${rankName(roundIndex)}`,
  roundTitle,
  roundDetail,

  roundColumnLabel: 'Wild',
  emptyHint: 'When someone goes out, enter what everyone else still holds.',
  ceiling: {
    max: maxPlausibleScore,
    reason: (roundIndex) => `the most a hand of ${handSize(roundIndex)} can hold`,
  },

  help: {
    title: 'Card Values',
    intro: "Count what's left in your hand. Going out scores 0.",
    layout: 'grid',
    rows: Object.entries(CARD_VALUES).map(([card, points]) => ({
      label: card,
      value: `${points} pts`,
    })),
    footnote: 'Wild cards count their printed value — a wild 7 is still 7.',
  },
};
