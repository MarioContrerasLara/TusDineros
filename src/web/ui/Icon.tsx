// Line drawings in a square of 24 by 24. Each one is a single SVG path.
const icons = {
  overview: 'M4 17l5-6 4 3.5L20 7',
  holdings: 'M5 20v-9M12 20V5M19 20v-6',
  transactions: 'M7 20V5M3.5 8.5 7 5l3.5 3.5M17 4v15M13.5 15.5 17 19l3.5-3.5',
  accounts: 'M4 10l8-5.5 8 5.5zM6.5 10v7M12 10v7M17.5 10v7M4 20h16',
  settings: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.5v5M9 14.5v5',
  next: 'M9.5 6l6 6-6 6',
  add: 'M12 5v14M5 12h14',
  close: 'M6 6l12 12M18 6L6 18',
  choose: 'M6 9.5l6 6 6-6',
  in: 'M12 5v13M6.5 12.5 12 18l5.5-5.5',
  out: 'M12 19V6M6.5 11.5 12 6l5.5 5.5',
  language: 'M12 4a8 8 0 1 0 0 16 8 8 0 1 0 0-16M4 12h16M12 4c-5 5-5 11 0 16M12 4c5 5 5 11 0 16',
  appearance: 'M12 4a8 8 0 1 0 0 16 8 8 0 1 0 0-16M12 4v16M12 8l5-2M12 12h8M12 16l5 2',
  person: 'M12 4.5a3.7 3.7 0 1 0 0 7.4 3.7 3.7 0 1 0 0-7.4M5 20c.6-4 3.4-5.6 7-5.6s6.4 1.6 7 5.6',
  leave: 'M10 5H5v14h5M10 12h10M16 8l4 4-4 4',
  blocks: 'M4.5 4.5h6v6h-6zM13.5 4.5h6v6h-6zM4.5 13.5h6v6h-6zM13.5 13.5h6v6h-6z',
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
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`flex-none ${className}`}
    >
      <path d={icons[name]} />
    </svg>
  );
}