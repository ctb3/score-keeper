import { useEffect, useMemo } from 'react';

import { maxPlausibleScore } from '../game/fiveCrowns';
import { useStore } from './gameStore';
import type { Game, PlayerId } from './types';

/**
 * The round being entered right now. Values live in the persisted store rather
 * than component state, so a refresh mid-entry keeps every keystroke — and both
 * entry modes read the same draft, so switching between them loses nothing.
 */
export function useRoundDraft(game: Game) {
  const roundIndex = game.rounds.length;

  const draft = useStore((state) => state.draft);
  const startDraft = useStore((state) => state.startDraft);
  const setDraftValue = useStore((state) => state.setDraftValue);
  const setDraftCursor = useStore((state) => state.setDraftCursor);
  const submitRound = useStore((state) => state.submitRound);

  useEffect(() => {
    startDraft(game.id, roundIndex);
  }, [game.id, roundIndex, startDraft]);

  const isCurrent = draft?.gameId === game.id && draft.roundIndex === roundIndex;
  const values = useMemo(() => (isCurrent ? draft.values : {}), [isCurrent, draft]);
  const cursor = isCurrent ? draft.cursor : 0;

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
    roundIndex,
    values,
    cursor,
    scores,
    ceiling,
    overCeiling,
    setValue: setDraftValue,
    setCursor: setDraftCursor,
    submit: () => submitRound(game.id, scores),
  };
}
