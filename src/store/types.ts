import type { GameTypeId } from '../game/games';

export type PlayerId = string;

export interface Player {
  id: PlayerId;
  name: string;
  /** Position in the roster. Drives the player's identity color. */
  seat: number;
}

export interface Round {
  /** 0-based round number, 0..10. */
  index: number;
  /** Points left in hand. Whoever went out is simply a 0 here. */
  scores: Record<PlayerId, number>;
}

export type GameStatus = 'active' | 'finished';

export interface Game {
  id: string;
  /** Which game's rules this is scored by. Only '5 crowns' exists so far. */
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

export type EntryMode = 'keypad' | 'grid';

export interface Settings {
  entryMode: EntryMode;
}

/** Scores typed but not yet submitted, kept so a refresh mid-entry loses nothing. */
export interface Draft {
  gameId: string;
  roundIndex: number;
  /** Raw input strings, so a half-typed "1" survives as "1" and not 1. */
  values: Record<PlayerId, string>;
  /** Keypad mode only: which player is on screen. */
  cursor: number;
}
