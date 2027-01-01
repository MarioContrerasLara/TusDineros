import { useEffect, useRef } from 'react';
import { Outlet, ScrollRestoration, useLocation } from 'react-router';
import { EnvironmentName } from './EnvironmentName';
import { Menu, type MenuItem } from './Menu';
import { appName } from './texts';

// The frame around every page: the menu, and the page itself in the place of <Outlet />.
export function Layout({ sections }: { sections: readonly MenuItem[] }) {
  const main = useRef<HTMLElement>(null);
  const { pathname } = useLocation();
  const shown = useRef(pathname);

  // When another page opens, the focus moves to its title. Otherwise someone who uses only the
  // keyboard loses their place, and a screen reader does not say that the page has changed.
  useEffect(() => {
    if (shown.current === pathname) return;
    shown.current = pathname;
    main.current?.querySelector('h1')?.focus({ preventScroll: true });
  }, [pathname]);

  return (
    <div className="flex min-h-dvh flex-col md:grid md:grid-cols-[14.25rem_minmax(0,1fr)]">
      <header className="sticky bottom-0 z-10 order-last border-t border-line bg-panel px-1.5 pt-1.5 md:top-0 md:order-none md:flex md:h-dvh md:flex-col md:overflow-y-auto md:border-0 md:px-3 md:py-6">
        <p className="hidden px-3 pb-5 text-xl font-bold tracking-tight md:block">{appName}</p>
        <Menu items={sections} />
        <p className="min-h-5 text-center text-[0.6875rem] leading-5 font-semibold wrap-anywhere text-soft md:mt-auto md:px-3 md:pt-6 md:text-left md:text-[0.8125rem]">
          <EnvironmentName />
        </p>
      </header>
      <main
        ref={main}
        className="flex w-full max-w-265 grow flex-col gap-7 px-4.5 pt-5 pb-7 md:px-10 md:pt-7 md:pb-12"
      >
        <Outlet />
      </main>
      {/* Opens a page at its top, and goes back to where the previous one was. */}
      <ScrollRestoration />
    </div>
  );
}