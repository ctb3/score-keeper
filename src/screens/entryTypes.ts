import type { ReactNode } from 'react';

import type { useRoundDraft } from '../store/useRoundDraft';
import type { Game } from '../store/types';

export interface EntryProps {
  game: Game;
  draft: ReturnType<typeof useRoundDraft>;
  onSave: () => void;
  notice: ReactNode;
}
