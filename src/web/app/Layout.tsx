import { useEffect, useRef } from 'react';
import { Outlet, ScrollRestoration, useLocation } from 'react-router';
import { AddButton } from '../features/accounts/AddButton';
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
    <div className="group flex min-h-dvh flex-col">
      <header className="max-md:group-has-data-form:hidden sticky bottom-0 z-10 order-last border-t border-line bg-background px-1 pt-1 pb-3 md:static md:order-none md:mx-auto md:flex md:min-h-17 md:w-full md:max-w-280 md:items-center md:gap-5 md:border-0 md:px-8 md:py-0">
        <p className="hidden flex-none items-baseline gap-2.5 md:flex">
          <span className="text-[1.0625rem] font-bold tracking-tight">{appName}</span>
          <EnvironmentName />
        </p>
        <Menu items={sections}>
          <AddButton />
        </Menu>
      </header>
      <main
        ref={main}
        className="mx-auto flex w-full max-w-280 grow flex-col gap-6 px-5 pt-2 pb-5 md:px-8 md:pt-6 md:pb-14"
      >
        <Outlet />
      </main>
      {/* Opens a page at its top, and goes back to where the previous one was. */}
      <ScrollRestoration />
    </div>
  );
}