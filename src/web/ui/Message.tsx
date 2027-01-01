import type { ReactNode } from 'react';
import { Icon } from './Icon';

const kinds = {
  info: { icon: 'info', colour: 'text-ink', role: 'status' },
  success: { icon: 'success', colour: 'text-gain', role: 'status' },
  // Screen readers say an alert at once, and the others when they have finished speaking.
  error: { icon: 'error', colour: 'text-loss', role: 'alert' },
} as const;

type Props = { kind?: keyof typeof kinds; children: ReactNode };

export function Message({ kind = 'info', children }: Props) {
  const { icon, colour, role } = kinds[kind];
  return (
    <div role={role} className="flex gap-3 rounded-lg bg-selected px-4 py-3.5">
      <Icon name={icon} className={`mt-px size-5.5 ${colour}`} />
      <div className="min-w-0 wrap-anywhere">{children}</div>
    </div>
  );
}