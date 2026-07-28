/**
 * Five peaks, one per crown in the game's name. Used at three sizes: tiny above
 * the active rail segment, small beside the leader, large on the winner.
 */
export function Crown({ size = 16, className }: { size?: number; className?: string }) {
  return (
    <svg
      className={className}
      width={size}
      height={(size * 10) / 24}
      viewBox="0 0 24 10"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M1 10V1l2.75 5.5L6.5 1l2.75 5.5L12 1l2.75 5.5L17.5 1l2.75 5.5L23 1v9z" />
    </svg>
  );
}
