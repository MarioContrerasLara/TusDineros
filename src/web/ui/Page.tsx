import { useEffect, type ReactNode } from 'react';
import { EnvironmentName } from '../app/EnvironmentName';
import { appName } from '../app/texts';

// What every page starts with: its title, also shown in the browser's tab.
export function Page({ title, children }: { title: string; children: ReactNode }) {
  useEffect(() => {
    document.title = `${title} · ${appName}`;
  }, [title]);

  return (
    <>
      <div className="flex min-h-11 items-center gap-2.5">
        {/* It can have the focus because Layout moves it here when another page opens. */}
        <h1
          tabIndex={-1}
          className="min-w-0 text-[1.375rem] leading-tight font-bold tracking-tight wrap-break-word"
        >
          {title}
        </h1>
        {/* On a computer it is at the top, next to the menu. */}
        <p className="flex-none md:hidden">
          <EnvironmentName />
        </p>
      </div>
      {children}
    </>
  );
}