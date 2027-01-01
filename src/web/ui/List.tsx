import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { Icon, type IconName } from './Icon';

export function List({ children }: { children: ReactNode }) {
  return <ul className="w-full">{children}</ul>;
}

type RowProps = {
  icon?: IconName;
  title: string;
  text?: string;
  // On the right: an amount, and something smaller below it.
  end?: ReactNode;
  endText?: ReactNode;
};

const row = 'flex min-h-15 items-center gap-3.5 py-1.5';

function Content({ icon, title, text, end, endText }: RowProps) {
  return (
    <>
      {icon && <RoundIcon name={icon} />}
      <span className="flex min-w-0 grow flex-col">
        <span className="font-semibold wrap-anywhere">{title}</span>
        {text && <span className="text-[0.8125rem] wrap-anywhere text-soft">{text}</span>}
      </span>
      {end && (
        <span className="flex flex-none flex-col items-end whitespace-nowrap">
          <span className="font-semibold">{end}</span>
          {endText && <span className="text-[0.8125rem]">{endText}</span>}
        </span>
      )}
    </>
  );
}

export function ListRow(props: RowProps) {
  return (
    <li className={row}>
      <Content {...props} />
    </li>
  );
}

// A row that opens something: a page of the app with "to", any other address with "href".
export function LinkRow({ to, href, ...props }: RowProps & { to?: string; href?: string }) {
  const content = (
    <>
      <Content {...props} />
      {to && <Icon name="next" className="size-5 text-soft" />}
    </>
  );
  const link = `${row} no-underline`;
  return (
    <li>
      {to ? (
        <Link to={to} className={link}>
          {content}
        </Link>
      ) : (
        <a href={href} className={link}>
          {content}
        </a>
      )}
    </li>
  );
}

type SelectRowProps<Value extends string> = {
  icon: IconName;
  title: string;
  // The language of an option, when it is not the language of the page.
  options: readonly { value: Value; label: string; lang?: string }[];
  value: Value;
  onChange: (value: Value) => void;
};

// A setting with a few values. The whole row is the browser's own list of choices, so that a phone
// shows the one its user knows.
export function SelectRow<Value extends string>(props: SelectRowProps<Value>) {
  const { icon, title, options, value, onChange } = props;
  return (
    <li className="relative">
      <div aria-hidden="true" className={`${row} pointer-events-none`}>
        <RoundIcon name={icon} />
        <span className="flex grow flex-col">
          <span className="font-semibold">{title}</span>
          <span className="text-[0.8125rem] text-soft">
            {options.find((option) => option.value === value)?.label}
          </span>
        </span>
        <Icon name="choose" className="size-5 text-soft" />
      </div>
      <select
        aria-label={title}
        value={value}
        onChange={(event) => {
          const chosen = options.find((option) => option.value === event.target.value);
          if (chosen) onChange(chosen.value);
        }}
        // Its own text is invisible, because the row above already shows the value. It also stays
        // invisible when the system forces its own colours, or it would cover the row.
        className="absolute inset-0 size-full cursor-pointer appearance-none bg-transparent text-base text-transparent forced-color-adjust-none"
      >
        {options.map((option) => (
          <option
            key={option.value}
            value={option.value}
            lang={option.lang}
            className="bg-background text-ink"
          >
            {option.label}
          </option>
        ))}
      </select>
    </li>
  );
}

function RoundIcon({ name }: { name: IconName }) {
  return (
    <span className="grid size-8 flex-none place-items-center rounded-full bg-ink text-background">
      <Icon name={name} className="size-4.5" />
    </span>
  );
}