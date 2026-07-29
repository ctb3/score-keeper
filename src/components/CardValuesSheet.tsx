import { useEffect, useRef } from 'react';

import { CARD_VALUES } from '../game/fiveCrowns';

/**
 * The scoring reference, for the moment mid-round when someone asks what a queen
 * is worth. Native <dialog> so Escape, focus trapping and the backdrop come free.
 */
export function CardValuesSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      className="sheet"
      ref={ref}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === ref.current) onClose();
      }}
    >
      <div className="sheet__panel">
        <div>
          <h2 className="topbar__title">Card Values</h2>
          <p className="topbar__sub">Count what's left in your hand. Going out scores 0.</p>
        </div>

        <div className="values">
          {Object.entries(CARD_VALUES).map(([card, points]) => (
            <div className="values__item" key={card}>
              <span className="values__card">{card}</span>
              <span className="values__pts">{points} pts</span>
            </div>
          ))}
        </div>

        <p className="muted" style={{ fontSize: 'var(--t-sm)' }}>
          Wild cards count their printed value — a wild 7 is still 7.
        </p>

        <button className="btn btn--block" onClick={onClose}>
          Close
        </button>
      </div>
    </dialog>
  );
}
