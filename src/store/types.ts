import type { GameTypeId } from '../game/games';

export type PlayerId = string;

/**
 * Whoever is being scored: one person in 5 Crowns, a whole team in Monikers.
 * A team is not a separate type because it keeps exactly one score per round,
 * which is what a player is.
 */
export interface Player {
  id: PlayerId;
  /** The player's name, or the team's. */
  name: string;
  /** Position in the roster. Drives the player's identity color. */
  seat: number;
  /** Who is on the team. Display only, and only in team games. */
  members?: string[];
}

export interface Round {
  /** 0-based round number. */
  index: number;
  /** One score per player. Its meaning is the game's: points left in hand in
   * 5 Crowns, cards guessed in Monikers. */
  scores: Record<PlayerId, number>;
}

export type GameStatus = 'active' | 'finished';

export interface Game {
  id: string;
  /** Which game's rules this is scored by. See `rulesFor`. */
  type: GameTypeId;
  createdAt: number;
  updatedAt: number;
  players: Player[];
  /** Completed rounds only — the current round is whatever comes next. */
  rounds: Round[];
  status: GameStatus;
  /** Empty until finished; more than one entry on a tie. */
  winnerIds: PlayerId[];
}

/**
 * The round being typed into the table but not yet saved. Persisted, so a
 * refresh mid-entry loses nothing.
 */
export interface Draft {
  gameId: string;
  roundIndex: number;
  /** Raw input strings, so a half-typed "1" survives as "1" and not 1. */
  values: Record<PlayerId, string>;
}
