import { useMemo } from 'react';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { TOTAL_ROUNDS, winnerIds } from '../game/fiveCrowns';
import type { Draft, EntryMode, Game, PlayerId, Settings } from './types';

const STORAGE_KEY = 'score-keeper/v1';
const RECENT_NAME_LIMIT = 12;

function newId(): string {
  return globalThis.crypto?.randomUUID?.() ?? `id-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

/** Status and winners are never authored — they always follow from the rounds. */
function settle(game: Game): Game {
  const finished = game.rounds.length >= TOTAL_ROUNDS;
  return {
    ...game,
    updatedAt: Date.now(),
    status: finished ? 'finished' : 'active',
    winnerIds: finished ? winnerIds(game) : [],
  };
}

interface StoreState {
  games: Record<string, Game>;
  settings: Settings;
  /** Scores typed but not yet submitted. One at a time — you play one round. */
  draft: Draft | null;
  /** Names from past games, offered as suggestions when setting up the next one. */
  recentNames: string[];

  createGame: (names: string[]) => string;
  playAgain: (gameId: string) => string | null;
  submitRound: (gameId: string, scores: Record<PlayerId, number>) => void;
  editRound: (gameId: string, roundIndex: number, scores: Record<PlayerId, number>) => void;
  undoLastRound: (gameId: string) => void;
  deleteGame: (gameId: string) => void;

  setEntryMode: (mode: EntryMode) => void;

  startDraft: (gameId: string, roundIndex: number) => void;
  setDraftValue: (playerId: PlayerId, value: string) => void;
  setDraftCursor: (cursor: number) => void;
  clearDraft: () => void;
}

export const useStore = create<StoreState>()(
  persist(
    (set, get) => ({
      games: {},
      settings: { entryMode: 'keypad' },
      draft: null,
      recentNames: [],

      createGame: (names) => {
        const id = newId();
        const now = Date.now();
        const game: Game = {
          id,
          createdAt: now,
          updatedAt: now,
          players: names.map((name, seat) => ({ id: newId(), name: name.trim(), seat })),
          rounds: [],
          status: 'active',
          winnerIds: [],
        };

        set((state) => ({
          games: { ...state.games, [id]: game },
          recentNames: [
            ...game.players.map((player) => player.name),
            ...state.recentNames.filter(
              (name) => !game.players.some((player) => player.name === name),
            ),
          ].slice(0, RECENT_NAME_LIMIT),
          draft: null,
        }));

        return id;
      },

      playAgain: (gameId) => {
        const previous = get().games[gameId];
        if (!previous) return null;
        return get().createGame(previous.players.map((player) => player.name));
      },

      submitRound: (gameId, scores) => {
        set((state) => {
          const game = state.games[gameId];
          if (!game || game.rounds.length >= TOTAL_ROUNDS) return state;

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

      setEntryMode: (mode) => set((state) => ({ settings: { ...state.settings, entryMode: mode } })),

      startDraft: (gameId, roundIndex) => {
        set((state) => {
          const existing = state.draft;
          // Returning to a round already in progress keeps what was typed.
          if (existing && existing.gameId === gameId && existing.roundIndex === roundIndex) {
            return state;
          }
          return { draft: { gameId, roundIndex, values: {}, cursor: 0 } };
        });
      },

      setDraftValue: (playerId, value) => {
        set((state) =>
          state.draft
            ? { draft: { ...state.draft, values: { ...state.draft.values, [playerId]: value } } }
            : state,
        );
      },

      setDraftCursor: (cursor) => {
        set((state) => (state.draft ? { draft: { ...state.draft, cursor } } : state));
      },

      clearDraft: () => set({ draft: null }),
    }),
    {
      name: STORAGE_KEY,
      version: 1,
      partialize: (state) => ({
        games: state.games,
        settings: state.settings,
        draft: state.draft,
        recentNames: state.recentNames,
      }),
      migrate: (persisted, version) => {
        // v1 is the first shipped shape; future versions reshape `persisted` here
        // rather than dropping saved games.
        if (version === 0) return persisted as never;
        return persisted as never;
      },
    },
  ),
);

/* Selectors ---------------------------------------------------------------- */

export function useGame(gameId: string | undefined): Game | undefined {
  return useStore((state) => (gameId ? state.games[gameId] : undefined));
}

export function useEntryMode(): EntryMode {
  return useStore((state) => state.settings.entryMode);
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
