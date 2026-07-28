/**
 * The app's mark, and the winner's. A cup with handles, a stem, a base — enough
 * to read as a trophy at favicon size and nothing more.
 */
export function Trophy({ size = 20, className }: { size?: number; className?: string }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M6.5 3h11v5.5a5.5 5.5 0 0 1-11 0V3z" />
      <path d="M6.5 4.35a3.4 3.4 0 0 0 0 6.8v-1.4a2 2 0 0 1 0-4z" />
      <path d="M17.5 4.35a3.4 3.4 0 0 1 0 6.8v-1.4a2 2 0 0 0 0-4z" />
      <path d="M10.9 13.5h2.2V17h-2.2z" />
      <path d="M7 17.5h10V20.5H7z" />
    </svg>
  );
}
