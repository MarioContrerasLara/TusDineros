import type { ComponentProps } from 'react';

const kinds = {
  // The one action a screen is for.
  main: 'bg-ink text-background',
  // Everything else, such as Cancel.
  other: 'bg-panel text-ink',
};

type Props = Omit<ComponentProps<'button'>, 'className'> & { kind?: keyof typeof kinds };

// Inside a form, write type="submit" on the button that sends it.
export function Button({ kind = 'main', type = 'button', ...button }: Props) {
  return (
    <button
      type={type}
      className={`min-h-11.5 rounded-[14px] px-5 font-semibold disabled:opacity-50 ${kinds[kind]}`}
      {...button}
    />
  );
}