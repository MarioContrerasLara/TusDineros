import { useEffect, type ReactNode } from 'react';
import { appName } from '../app/texts';
import { LanguageSwitch } from '../language/LanguageSwitch';

// What every page starts with: its title, also shown in the browser's tab, and the language switch.
export function Page({ title, children }: { title: string; children: ReactNode }) {
  useEffect(() => {
    document.title = `${title} · ${appName}`;
  }, [title]);

  return (
    <>
      {/* The switch moves below the title only when the longest word of the title needs the room. */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        {/* It can have the focus because Layout moves it here when another page opens. */}
        <h1
          tabIndex={-1}
          className="min-w-0 grow basis-[min-content] text-[1.625rem] leading-tight font-bold wrap-break-word"
        >
          {title}
        </h1>
        <div className="flex-none">
          <LanguageSwitch short />
        </div>
      </div>
      {children}
    </>
  );
}