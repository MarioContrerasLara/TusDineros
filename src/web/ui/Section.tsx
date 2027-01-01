import type { ReactNode } from 'react';

// A part of a page, with its own heading.
export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col items-start gap-2.5">
      <h2 className="text-lg leading-snug font-semibold">{title}</h2>
      {children}
    </section>
  );
}