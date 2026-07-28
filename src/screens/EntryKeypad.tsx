import { playerColor, rankName } from '../game/fiveCrowns';
import { cssVars } from '../lib/style';
import type { EntryProps } from './entryTypes';

const MAX_DIGITS = 4;
const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

/**
 * One player at a time on a keypad of our own, so the native keyboard never
 * opens: no viewport jump, no zoom, and the thumb stays in one place.
 */
export function EntryKeypad({ game, draft, onSave, notice }: EntryProps) {
  const { values, cursor, setValue, setCursor, roundIndex } = draft;

  const index = Math.min(cursor, game.players.length - 1);
  const player = game.players[index];
  if (!player) return null;

  const raw = values[player.id] ?? '';
  const isLast = index === game.players.length - 1;

  function press(digit: string) {
    if (!player) return;
    const next = (raw === '0' ? '' : raw) + digit;
    if (next.length > MAX_DIGITS) return;
    setValue(player.id, next);
  }

  function backspace() {
    if (!player) return;
    setValue(player.id, raw.slice(0, -1));
  }

  return (
    <>
      <main className="screen entry">
        <div className="pips" role="tablist" aria-label="Players this round">
          {game.players.map((entry, i) => (
            <button
              key={entry.id}
              role="tab"
              aria-selected={i === index}
              aria-label={entry.name}
              className={`pips__pip${i < index ? ' pips__pip--done' : ''}${
                i === index ? ' pips__pip--now' : ''
              }`}
              onClick={() => setCursor(i)}
            />
          ))}
        </div>

        <div className="entry__who">
          <p className="eyebrow">Cards left in hand</p>
          <h2 className="entry__name" style={cssVars({ '--who-color': playerColor(player.seat) })}>
            {player.name}
          </h2>
        </div>

        <output className={`entry__readout${raw === '' ? ' entry__readout--empty' : ''}`}>
          {raw === '' ? '0' : raw}
        </output>

        {notice}

        <div className="keypad">
          {KEYS.map((key) => (
            <button key={key} className="keypad__key" onClick={() => press(key)}>
              {key}
            </button>
          ))}
          <button
            className="keypad__key keypad__key--util"
            onClick={() => setCursor(Math.max(0, index - 1))}
            disabled={index === 0}
          >
            Back
          </button>
          <button className="keypad__key" onClick={() => press('0')}>
            0
          </button>
          <button
            className="keypad__key keypad__key--util"
            onClick={backspace}
            disabled={raw === ''}
            aria-label="Delete last digit"
          >
            ⌫
          </button>
        </div>
      </main>

      <div className="dock">
        <button
          className="btn btn--primary btn--block"
          onClick={() => (isLast ? onSave() : setCursor(index + 1))}
        >
          {isLast ? `Save the ${rankName(roundIndex)}` : `Next · ${game.players[index + 1]?.name}`}
        </button>
      </div>
    </>
  );
}
