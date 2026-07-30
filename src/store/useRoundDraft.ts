import { useMemo } from 'react';

import { rulesFor } from '../game/rules';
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

  /** Blank means zero — going out in 5 Crowns, a blank turn in Monikers. */
  const scores = useMemo(() => {
    const result: Record<PlayerId, number> = {};
    for (const player of game.players) {
      const raw = values[player.id] ?? '';
      result[player.id] = raw === '' ? 0 : Number.parseInt(raw, 10);
    }
    return result;
  }, [game.players, values]);

  // Games with no plausible maximum never query an entry.
  const ceiling = rulesFor(game.type).ceiling?.max(roundIndex) ?? null;
  const overCeiling =
    ceiling === null
      ? []
      : game.players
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
