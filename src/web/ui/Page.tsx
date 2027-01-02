import { useEffect, type ReactNode } from 'react';
import { Link } from 'react-router';
import { EnvironmentName } from '../app/EnvironmentName';
import { appName } from '../app/texts';
import { useTexts } from '../language/LanguageProvider';
import { Icon } from './Icon';
import { sharedTexts } from './texts';

type Props = {
  title: string;
  // On a phone, at the right of the title. A computer has the same at the top.
  action?: ReactNode;
  // For a form: where its cross goes. On a phone the form then fills the screen, without the menu.
  closeTo?: string;
  children: ReactNode;
};

// What every page starts with: its title, also shown in the browser's tab.
export function Page({ title, action, closeTo, children }: Props) {
  const t = useTexts(sharedTexts);
  useEffect(() => {
    document.title = `${title} · ${appName}`;
  }, [title]);

  return (
    <>
      <div
        data-form={closeTo ? '' : undefined}
        className={`flex min-h-11 items-center gap-2.5 ${closeTo ? 'w-full max-w-155' : ''}`}
      >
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
        {action && <div className="ml-auto flex-none md:hidden">{action}</div>}
        {closeTo && (
          <Link
            to={closeTo}
            aria-label={t.close}
            className="-mr-2.5 ml-auto grid size-11 flex-none place-items-center"
          >
            <Icon name="close" className="size-6" />
          </Link>
        )}
      </div>
      {children}
    </>
  );
}