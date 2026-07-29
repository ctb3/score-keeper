import { useMemo } from 'react';

import { maxPlausibleScore } from '../game/fiveCrowns';
import { useStore } from './gameStore';
import type { Game, PlayerId } from './types';

/**
 * The round being entered right now, as a row at the bottom of the table.
 * Values live in the persisted store rather than component state, so a refresh
 * mid-entry keeps every keystroke.
 */
export function useRoundDraft(game: Game) {
  const roundIndex = game.rounds.length;

  const draft = useStore((state) => state.draft);
  const setDraftValue = useStore((state) => state.setDraftValue);
  const clearDraft = useStore((state) => state.clearDraft);
  const submitRound = useStore((state) => state.submitRound);

  /** True while the round is being typed into the table. */
  const isOpen = draft?.gameId === game.id && draft.roundIndex === roundIndex;
  const values = useMemo(() => (isOpen ? draft.values : {}), [isOpen, draft]);

  /** Blank means the player went out — the fast, common case. */
  const scores = useMemo(() => {
    const result: Record<PlayerId, number> = {};
    for (const player of game.players) {
      const raw = values[player.id] ?? '';
      result[player.id] = raw === '' ? 0 : Number.parseInt(raw, 10);
    }
    return result;
  }, [game.players, values]);

  const ceiling = maxPlausibleScore(roundIndex);
  const overCeiling = game.players
    .filter((player) => (scores[player.id] ?? 0) > ceiling)
    .map((player) => player.name);

  return {
    isOpen,
    roundIndex,
    values,
    scores,
    ceiling,
    overCeiling,
    setValue: setDraftValue,
    cancel: clearDraft,
    submit: () => submitRound(game.id, scores),
  };
}
