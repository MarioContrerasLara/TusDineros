import { useEffect, useRef, type FormEvent, type ReactNode } from 'react';
import { isLastFour, lastFourOf, longestName, type AccountType } from '../../../domain/accounts';
import { useTexts } from '../../language/LanguageProvider';
import { Button } from '../../ui/Button';
import { TextField } from '../../ui/Field';
import { Message } from '../../ui/Message';
import { accountsTexts } from './texts';

// What adding an account and changing one have in common.

type FormProps = {
  // What is wrong in the fields. A new object moves the focus to the first wrong field.
  errors: object;
  // Why the server did not save it.
  problem?: string;
  button: string;
  sending: boolean;
  // On a phone, puts the button at the bottom of the screen, near the thumb.
  fills?: boolean;
  onSubmit: () => void;
  children: ReactNode;
};

export function AccountForm(props: FormProps) {
  const { errors, problem, button, sending, fills, onSubmit, children } = props;
  const form = useRef<HTMLFormElement>(null);

  useEffect(() => {
    form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [errors]);

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!sending) onSubmit();
  }

  return (
    <form
      ref={form}
      noValidate
      onSubmit={submit}
      className={`flex w-full max-w-155 flex-col gap-4 ${fills ? 'grow md:grow-0' : ''}`}
    >
      {children}
      <div className="mt-auto flex flex-col gap-3 pt-2 md:mt-0">
        {problem && <Message kind="error">{problem}</Message>}
        <Button type="submit" disabled={sending}>
          {button}
        </Button>
      </div>
    </form>
  );
}

type NameProps = { type: AccountType; value: string; onChange: (value: string) => void };

export function NameField({ type, value, onChange }: NameProps) {
  const t = useTexts(accountsTexts);
  const hint = t.nameHint.replace('{type}', t[type]);
  return (
    <TextField
      label={t.name}
      hint={hint}
      maxLength={longestName}
      autoComplete="off"
      value={value}
      onChange={(event) => onChange(event.target.value)}
    />
  );
}

type LastFourProps = { value: string; onChange: (value: string) => void; error?: string };

// Keeps only the end of what is typed or pasted, so the full number is never sent anywhere.
export function LastFourField({ value, onChange, error }: LastFourProps) {
  const t = useTexts(accountsTexts);
  return (
    <TextField
      label={t.lastFour}
      hint={t.lastFourHint}
      error={error}
      autoComplete="off"
      autoCapitalize="characters"
      spellCheck={false}
      value={value}
      onChange={(event) => onChange(lastFourOf(event.target.value))}
    />
  );
}

export const lastFourIsFine = (lastFour: string) => !lastFour || isLastFour(lastFour);