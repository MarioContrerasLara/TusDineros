import type { ComponentProps } from 'react';
import { Link } from 'react-router';

const kinds = {
  // The one action a screen is for.
  main: 'bg-ink text-background',
  // Everything else, such as Cancel.
  other: 'bg-panel text-ink',
  // What cannot be undone.
  danger: 'text-loss',
};
const shape = 'min-h-11.5 rounded-[14px] px-5 font-semibold';

type Props = Omit<ComponentProps<'button'>, 'className'> & { kind?: keyof typeof kinds };

// Inside a form, write type="submit" on the button that sends it.
export function Button({ kind = 'main', type = 'button', ...button }: Props) {
  return (
    <button type={type} className={`${shape} disabled:opacity-50 ${kinds[kind]}`} {...button} />
  );
}

// Looks like the main button, and opens another page of the app.
export function ButtonLink({ to, children }: { to: string; children: string }) {
  return (
    <Link
      to={to}
      className={`${shape} ${kinds.main} inline-flex items-center justify-center no-underline`}
    >
      {children}
    </Link>
  );
}