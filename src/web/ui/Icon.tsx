// Line drawings in a square of 24 by 24. Each one is a single SVG path.
const icons = {
  overview: 'M4 13h6V4H4zM14 20h6v-9h-6zM4 20h6v-3H4zM14 7h6V4h-6z',
  holdings: 'M4 19V9M10 19V5M16 19v-7M21 19H3',
  transactions: 'M4 8h14M14 4l4 4-4 4M20 16H6M10 12l-4 4 4 4',
  accounts: 'M3 10 12 4l9 6M5 10v8M10 10v8M14 10v8M19 10v8M3 20h18',
  settings: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4',
  info: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M12 11v5M12 8v.01',
  success: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M8 12.5l2.7 2.7L16 9.5',
  error: 'M12 4 2.8 20h18.4zM12 10v4M12 17v.01',
};
export type IconName = keyof typeof icons;

// Hidden from screen readers, because there is always a text next to it.
export function Icon({ name, className = 'size-5.5' }: { name: IconName; className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`flex-none ${className}`}
    >
      <path d={icons[name]} />
    </svg>
  );
}