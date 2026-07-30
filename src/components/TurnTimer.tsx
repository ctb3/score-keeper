import { useCallback, useEffect, useRef, useState } from 'react';

import { TURN_SECONDS } from '../game/monikers';
import { cssVars } from '../lib/style';

const TICK_MS = 100;

/**
 * The turn clock. It counts against a deadline rather than decrementing a
 * counter, because a phone that locks or a tab that goes to the background
 * throttles timers — and a minute that quietly ran long is worse than no clock
 * at all.
 *
 * Deliberately not persisted: a refresh mid-turn means the turn is over.
 */
export function TurnTimer({ seconds = TURN_SECONDS }: { seconds?: number }) {
  const total = seconds * 1000;
  const [left, setLeft] = useState(total);
  const [running, setRunning] = useState(false);

  const deadline = useRef(0);
  const audio = useRef<AudioContext | null>(null);

  const done = left === 0;

  /**
   * Two short tones and a buzz. The context is opened on the Start tap and kept,
   * because iOS only lets audio begin inside a gesture — by the time the clock
   * runs out there is no gesture left to borrow.
   */
  const alarm = useCallback(() => {
    navigator.vibrate?.([200, 100, 200]);

    const context = audio.current;
    if (!context) return;

    for (const [index, at] of [0, 0.32].entries()) {
      const start = context.currentTime + at;
      const tone = context.createOscillator();
      const level = context.createGain();

      tone.type = 'square';
      tone.frequency.value = index === 0 ? 880 : 660;
      level.gain.setValueAtTime(0.0001, start);
      level.gain.exponentialRampToValueAtTime(0.25, start + 0.01);
      level.gain.exponentialRampToValueAtTime(0.0001, start + 0.26);

      tone.connect(level).connect(context.destination);
      tone.start(start);
      tone.stop(start + 0.28);
    }
  }, []);

  useEffect(() => {
    if (!running) return;

    const id = setInterval(() => {
      const remaining = Math.max(0, deadline.current - Date.now());
      setLeft(remaining);
      if (remaining === 0) {
        setRunning(false);
        alarm();
      }
    }, TICK_MS);

    return () => clearInterval(id);
  }, [running, alarm]);

  function start() {
    // Opening the context here is what buys the right to make a sound later.
    if (!audio.current) {
      const Context = window.AudioContext ?? (window as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (Context) audio.current = new Context();
    }
    void audio.current?.resume();

    deadline.current = Date.now() + (done ? total : left);
    if (done) setLeft(total);
    setRunning(true);
  }

  function pause() {
    setLeft(Math.max(0, deadline.current - Date.now()));
    setRunning(false);
  }

  function reset() {
    setRunning(false);
    setLeft(total);
  }

  // Round up, so a clock reading 0:00 really is out of time.
  const wholeSeconds = Math.ceil(left / 1000);
  const clock = `${Math.floor(wholeSeconds / 60)}:${String(wholeSeconds % 60).padStart(2, '0')}`;

  return (
    <section
      className={`timer${running ? ' timer--running' : ''}${done ? ' timer--done' : ''}`}
      style={cssVars({ '--timer-left': `${(left / total) * 100}%` })}
    >
      <span className="timer__bar" aria-hidden="true" />
      <span className="timer__clock num" role="timer" aria-label={`${wholeSeconds} seconds left`}>
        {clock}
      </span>
      <div className="timer__controls">
        <button className="btn btn--primary" onClick={running ? pause : start}>
          {running ? 'Pause' : done ? 'Next Turn' : left === total ? 'Start Turn' : 'Resume'}
        </button>
        <button className="btn btn--ghost" onClick={reset} disabled={left === total && !running}>
          Reset
        </button>
      </div>
    </section>
  );
}
