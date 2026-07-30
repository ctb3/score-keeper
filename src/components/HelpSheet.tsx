import { useEffect, useRef } from 'react';

import type { GameRules } from '../game/rules';

/**
 * The game's reference, for the moment mid-round when someone asks what a queen
 * is worth or whether you can hum in charades. Native <dialog> so Escape, focus
 * trapping and the backdrop come free.
 */
export function HelpSheet({
  help,
  open,
  onClose,
}: {
  help: GameRules['help'];
  open: boolean;
  onClose: () => void;
}) {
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
          <h2 className="topbar__title">{help.title}</h2>
          <p className="topbar__sub">{help.intro}</p>
        </div>

        <div className={`values${help.layout === 'prose' ? ' values--prose' : ''}`}>
          {help.rows.map((row) => (
            <div className="values__item" key={row.label}>
              <span className="values__card">{row.label}</span>
              <span className="values__pts">{row.value}</span>
            </div>
          ))}
        </div>

        {help.footnote && (
          <p className="muted" style={{ fontSize: 'var(--t-sm)' }}>
            {help.footnote}
          </p>
        )}

        <button className="btn btn--block" onClick={onClose}>
          Close
        </button>
      </div>
    </dialog>
  );
}
