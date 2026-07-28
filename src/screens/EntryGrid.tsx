import { useRef } from 'react';

import { playerColor, rankName, totals } from '../game/fiveCrowns';
import { cssVars } from '../lib/style';
import type { EntryProps } from './entryTypes';

const MAX_DIGITS = 4;

/**
 * Every player on one screen with the native numeric keyboard. Fewer taps than
 * the keypad when you already know all the numbers, at the cost of the keyboard
 * covering half the screen.
 */
export function EntryGrid({ game, draft, onSave, notice }: EntryProps) {
  const { values, setValue, roundIndex, scores } = draft;
  const inputs = useRef<(HTMLInputElement | null)[]>([]);
  const runningTotals = totals(game);

  function change(playerId: string, value: string) {
    setValue(playerId, value.replace(/\D/g, '').slice(0, MAX_DIGITS));
  }

  return (
    <>
      <main className="screen">
        <p className="eyebrow">Cards left in hand · blank counts as 0</p>

        <div className="stack">
          {game.players.map((player, index) => {
            const raw = values[player.id] ?? '';
            const before = runningTotals[player.id] ?? 0;

            return (
              <label
                className="gridrow"
                key={player.id}
                style={cssVars({ '--dot-color': playerColor(player.seat) })}
              >
                <span className="gridrow__label">
                  <span className="dot" />
                  <span className="gridrow__text">
                    <span className="gridrow__name">{player.name}</span>
                    <span className="gridrow__running">
                      {before} → {before + (scores[player.id] ?? 0)}
                    </span>
                  </span>
                </span>
                <input
                  ref={(element) => {
                    inputs.current[index] = element;
                  }}
                  className="gridrow__input"
                  value={raw}
                  onChange={(event) => change(player.id, event.target.value)}
                  onFocus={(event) => event.target.select()}
                  inputMode="numeric"
                  pattern="[0-9]*"
                  enterKeyHint={index === game.players.length - 1 ? 'done' : 'next'}
                  placeholder="0"
                  aria-label={`${player.name} score`}
                  onKeyDown={(event) => {
                    if (event.key !== 'Enter') return;
                    event.preventDefault();
                    const next = inputs.current[index + 1];
                    if (next) next.focus();
                    else event.currentTarget.blur();
                  }}
                />
              </label>
            );
          })}
        </div>

        {notice}
      </main>

      <div className="dock">
        <button className="btn btn--primary btn--block" onClick={onSave}>
          Save the {rankName(roundIndex)}
        </button>
      </div>
    </>
  );
}
