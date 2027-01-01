import type { ReactNode } from 'react';

type Props = {
  title: string;
  text: string;
  // What to do about it, usually a Button.
  children?: ReactNode;
};

// In the middle of the page. On a phone, what to do is a wide button at the bottom, near the thumb.
export function EmptyState({ title, text, children }: Props) {
  return (
    <section className="flex w-full grow flex-col items-center gap-6 text-center md:justify-center md:py-16">
      <div className="my-auto flex flex-col gap-1.5 py-10 md:my-0 md:py-0">
        <h2 className="text-[1.0625rem] font-bold">{title}</h2>
        <p className="max-w-80 text-balance text-soft">{text}</p>
      </div>
      {children && <div className="flex w-full flex-col md:w-auto">{children}</div>}
    </section>
  );
}