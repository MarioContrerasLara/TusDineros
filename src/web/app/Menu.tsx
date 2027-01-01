import { NavLink } from 'react-router';
import { useLanguage, useTexts } from '../language/LanguageProvider';
import type { Text } from '../language/language';
import { Icon, type IconName } from '../ui/Icon';
import { appTexts } from './texts';

export type MenuItem = { path: string; title: Text; icon: IconName };

// On a phone the letters never grow beyond what fits, also when the browser is set to large text.
const item =
  'flex min-h-13.5 grow flex-col items-center justify-center gap-0.75 rounded-lg text-[min(0.71875rem,3.6vw)] font-medium tracking-tight text-soft no-underline' +
  ' md:min-h-11 md:grow-0 md:flex-row md:justify-start md:gap-3 md:px-3 md:text-[0.9375rem] md:tracking-normal md:hover:underline' +
  ' aria-[current=page]:bg-selected aria-[current=page]:text-ink md:aria-[current=page]:font-semibold';

// At the bottom of a phone and at the side of a computer.
export function Menu({ items }: { items: readonly MenuItem[] }) {
  const t = useTexts(appTexts);
  const { language } = useLanguage();
  return (
    <nav aria-label={t.mainMenu} className="flex md:flex-col md:gap-1">
      {items.map(({ path, title, icon }) => (
        // NavLink marks the current section, for the styles above and for screen readers.
        <NavLink key={path} to={path} end={path === '/'} className={item}>
          <Icon name={icon} />
          {title[language]}
        </NavLink>
      ))}
    </nav>
  );
}