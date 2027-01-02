import { Fragment, type ReactNode } from 'react';
import { NavLink } from 'react-router';
import { useLanguage, useTexts } from '../language/LanguageProvider';
import type { Text } from '../language/language';
import { Icon, type IconName } from '../ui/Icon';
import { appTexts } from './texts';

export type MenuItem = {
  path: string;
  title: Text;
  icon: IconName;
  // On a computer, where the others are words, this one is only its icon at the far right.
  aside?: boolean;
};

// On a phone the letters never grow beyond what fits, also when the browser is set to large text.
const item =
  'flex min-h-13 grow basis-0 flex-col items-center justify-center gap-0.5 text-[min(0.6875rem,3.4vw)] font-semibold text-soft no-underline aria-[current=page]:text-ink' +
  ' md:min-h-11 md:grow-0 md:basis-auto md:flex-row md:px-3 md:text-[0.9375rem] md:hover:text-ink';

// At the bottom of a phone and at the top of a computer. What is inside it only shows on a computer,
// before the icon at the far right.
export function Menu({ items, children }: { items: readonly MenuItem[]; children?: ReactNode }) {
  const t = useTexts(appTexts);
  const { language } = useLanguage();
  return (
    <nav aria-label={t.mainMenu} className="flex md:grow md:gap-1">
      {items.map(({ path, title, icon, aside }) => (
        <Fragment key={path}>
          {aside && <div className="ml-auto hidden md:block">{children}</div>}
          {/* NavLink marks the current section, for the styles above and for screen readers. */}
          <NavLink to={path} end={path === '/'} className={`${item} ${aside ? 'md:-mr-3' : ''}`}>
            <Icon name={icon} className={`size-5.5 ${aside ? '' : 'md:hidden'}`} />
            <span className={aside ? 'md:sr-only' : ''}>{title[language]}</span>
          </NavLink>
        </Fragment>
      ))}
    </nav>
  );
}