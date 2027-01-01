import type { ReactNode } from 'react';
import { Icon, type IconName } from './Icon';

type Props = {
  icon: IconName;
  title: string;
  text: string;
  // What to do about it, usually a Button.
  children?: ReactNode;
};

export function EmptyState({ icon, title, text, children }: Props) {
  return (
    <section className="flex max-w-115 flex-col items-start gap-3.5 py-10">
      <Icon name={icon} className="size-13 stroke-[1.4] text-picture" />
      <h2 className="text-[1.375rem] leading-tight font-bold">{title}</h2>
      <p className="text-pretty text-soft">{text}</p>
      {children}
    </section>
  );
}