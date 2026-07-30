import type { GameRules } from './rules';
import { makeScoring } from './scoring';

/**
 * Monikers: one deck, three passes. Teams take turns clueing as many cards as
 * they can inside a minute, and every card that gets guessed scores a point for
 * the clueing team. When the deck runs out the round ends, the same cards are
 * shuffled back in, and the next round makes them harder to give away — first
 * you can say anything, then one word, then nothing at all.
 *
 * Cards guessed are points, so the highest total after three rounds wins.
 */

export const TOTAL_ROUNDS = 3;

/** The turn length everyone plays to. */
export const TURN_SECONDS = 60;

const ROUNDS = [
  {
    label: '1',
    title: 'Describe It',
    help: 'Say anything you like except the name on the card.',
  },
  {
    label: '2',
    title: 'One Word',
    help: 'A single word per card, then stop. No gestures.',
  },
  {
    label: '3',
    title: 'Charades',
    help: 'Act it out. No words, no sounds, no pointing at things.',
  },
] as const;

function round(roundIndex: number): (typeof ROUNDS)[number] {
  const entry = ROUNDS[roundIndex];
  if (!entry) throw new RangeError(`No round ${roundIndex} in Monikers`);
  return entry;
}

const scoring = makeScoring({ totalRounds: TOTAL_ROUNDS, direction: 'high' });

export const monikers: GameRules = {
  ...scoring,
  id: 'monikers',
  totalRounds: TOTAL_ROUNDS,
  direction: 'high',
  entity: { one: 'Team', many: 'Teams' },
  teams: true,
  timer: true,

  roundLabel: (roundIndex) => round(roundIndex).label,
  roundName: (roundIndex) => `Round ${roundIndex + 1}`,
  roundTitle: (roundIndex) => round(roundIndex).title,
  roundDetail: (roundIndex) => `round ${roundIndex + 1} of ${TOTAL_ROUNDS} · same deck`,

  roundColumnLabel: 'Round',
  emptyHint: 'When the deck runs out, enter how many points each team got.',
  // No deck size is recorded, so there is no total worth querying.

  help: {
    title: 'The Three Rounds',
    intro: `Same deck all game. ${TURN_SECONDS} seconds a turn, one point a card.`,
    layout: 'prose',
    rows: ROUNDS.map((entry) => ({ label: entry.title, value: entry.help })),
    footnote: 'Pass all you like — a passed card goes back in the deck.',
  },
};
