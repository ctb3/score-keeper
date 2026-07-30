import { useMemo } from 'react';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { DEFAULT_GAME_TYPE, type GameTypeId } from '../game/games';
import { rulesFor } from '../game/rules';
import type { Draft, Game, PlayerId } from './types';

const STORAGE_KEY = 'score-keeper/v1';
const RECENT_NAME_LIMIT = 12;

/**
 * A roster row on its way into a game: a bare name for a flat roster, or a name
 * with the people behind it for a team game.
 */
export interface RosterEntry {
  name: string;
  members?: string[];
}

function newId(): string {
  return globalThis.crypto?.randomUUID?.() ?? `id-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

/** Status and winners are never authored — they always follow from the rounds. */
function settle(game: Game): Game {
  const rules = rulesFor(game.type);
  const finished = rules.isComplete(game);
  return {
    ...game,
    updatedAt: Date.now(),
    status: finished ? 'finished' : 'active',
    winnerIds: finished ? rules.winnerIds(game) : [],
  };
}

interface StoreState {
  games: Record<string, Game>;
  /** Scores typed but not yet submitted. One at a time — you play one round. */
  draft: Draft | null;
  /** Names from past games, offered as suggestions when setting up the next one. */
  recentNames: string[];

  createGame: (roster: (string | RosterEntry)[], type?: GameTypeId) => string;
  playAgain: (gameId: string) => string | null;
  submitRound: (gameId: string, scores: Record<PlayerId, number>) => void;
  editRound: (gameId: string, roundIndex: number, scores: Record<PlayerId, number>) => void;
  undoLastRound: (gameId: string) => void;
  deleteGame: (gameId: string) => void;

  startDraft: (gameId: string, roundIndex: number) => void;
  setDraftValue: (playerId: PlayerId, value: string) => void;
  clearDraft: () => void;
}

export const useStore = create<StoreState>()(
  persist(
    (set, get) => ({
      games: {},
      draft: null,
      recentNames: [],

      createGame: (roster, type = DEFAULT_GAME_TYPE) => {
        const id = newId();
        const now = Date.now();
        const game: Game = {
          id,
          type,
          createdAt: now,
          updatedAt: now,
          players: roster.map((entry, seat) => {
            const { name, members } = typeof entry === 'string' ? { name: entry } : entry;
            const people = members?.map((member) => member.trim()).filter(Boolean);
            return {
              id: newId(),
              name: name.trim(),
              seat,
              ...(people?.length ? { members: people } : {}),
            };
          }),
          rounds: [],
          status: 'active',
          winnerIds: [],
        };

        // Team names are not people, so only the members of a team game are
        // worth offering back as suggestions.
        const played = game.players.flatMap((player) => player.members ?? [player.name]);

        set((state) => ({
          games: { ...state.games, [id]: game },
          recentNames: [
            ...played,
            ...state.recentNames.filter((name) => !played.includes(name)),
          ].slice(0, RECENT_NAME_LIMIT),
          draft: null,
        }));

        return id;
      },

      playAgain: (gameId) => {
        const previous = get().games[gameId];
        if (!previous) return null;
        return get().createGame(
          previous.players.map((player) => ({ name: player.name, members: player.members })),
          previous.type,
        );
      },

      submitRound: (gameId, scores) => {
        set((state) => {
          const game = state.games[gameId];
          if (!game || rulesFor(game.type).isComplete(game)) return state;

          const next = settle({
            ...game,
            rounds: [...game.rounds, { index: game.rounds.length, scores }],
          });
          return { games: { ...state.games, [gameId]: next }, draft: null };
        });
      },

      editRound: (gameId, roundIndex, scores) => {
        set((state) => {
          const game = state.games[gameId];
          if (!game || !game.rounds[roundIndex]) return state;

          const next = settle({
            ...game,
            rounds: game.rounds.map((round, index) =>
              index === roundIndex ? { ...round, scores } : round,
            ),
          });
          return { games: { ...state.games, [gameId]: next } };
        });
      },

      undoLastRound: (gameId) => {
        set((state) => {
          const game = state.games[gameId];
          if (!game || game.rounds.length === 0) return state;

          const next = settle({ ...game, rounds: game.rounds.slice(0, -1) });
          return { games: { ...state.games, [gameId]: next }, draft: null };
        });
      },

      deleteGame: (gameId) => {
        set((state) => {
          if (!state.games[gameId]) return state;
          const games = { ...state.games };
          delete games[gameId];
          return { games, draft: state.draft?.gameId === gameId ? null : state.draft };
        });
      },

      startDraft: (gameId, roundIndex) => {
        set((state) => {
          const existing = state.draft;
          // Returning to a round already in progress keeps what was typed.
          if (existing && existing.gameId === gameId && existing.roundIndex === roundIndex) {
            return state;
          }
          return { draft: { gameId, roundIndex, values: {} } };
        });
      },

      setDraftValue: (playerId, value) => {
        set((state) =>
          state.draft
            ? { draft: { ...state.draft, values: { ...state.draft.values, [playerId]: value } } }
            : state,
        );
      },

      clearDraft: () => set({ draft: null }),
    }),
    {
      name: STORAGE_KEY,
      version: 3,
      partialize: (state) => ({
        games: state.games,
        draft: state.draft,
        recentNames: state.recentNames,
      }),
      migrate: (persisted, version) => {
        const state = persisted as {
          games?: Record<string, Game>;
          settings?: unknown;
          draft?: Draft | null;
        };

        // v1 had no game type: everything saved back then was 5 Crowns.
        if (version < 2 && state.games) {
          for (const game of Object.values(state.games)) {
            game.type ??= DEFAULT_GAME_TYPE;
          }
        }

        // v2 chose between a keypad and a grid on their own screen. Scores are
        // typed into the table now, so the setting and its cursor are gone.
        if (version < 3) {
          delete state.settings;
          if (state.draft) delete (state.draft as { cursor?: number }).cursor;
        }

        return state as never;
      },
    },
  ),
);

/* Selectors ---------------------------------------------------------------- */

export function useGame(gameId: string | undefined): Game | undefined {
  return useStore((state) => (gameId ? state.games[gameId] : undefined));
}

/**
 * Games newest-activity first, split into the two lists Home shows. Memoized on
 * the games map so the derived arrays stay referentially stable between renders.
 */
export function useGameLists(): { active: Game[]; finished: Game[] } {
  const games = useStore((state) => state.games);

  return useMemo(() => {
    const all = Object.values(games).sort((a, b) => b.updatedAt - a.updatedAt);
    return {
      active: all.filter((game) => game.status === 'active'),
      finished: all.filter((game) => game.status === 'finished'),
    };
  }, [games]);
}
