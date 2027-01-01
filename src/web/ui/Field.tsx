import { useId, type ComponentProps, type ReactNode } from 'react';

type Common = {
  label: string;
  // Help that is always visible.
  hint?: string;
  // What is wrong and how to correct it. Leave it out while the value is fine.
  error?: string;
};

// What a field decides by itself.
type Ours = 'id' | 'className';

const box =
  'h-12.5 w-full min-w-0 rounded-xl border border-edge bg-background px-3.5 text-base font-semibold text-ink aria-invalid:border-2 aria-invalid:border-loss';

// Connects the box with its hint and error, so that a screen reader reads them together.
function connect(id: string, { hint, error }: Common) {
  const described = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ');
  return { id, 'aria-invalid': Boolean(error), 'aria-describedby': described || undefined };
}

function Field({ id, label, hint, error, children }: Common & { id: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex min-w-0 flex-col justify-end gap-1.5">
        <label htmlFor={id} className="text-sm text-soft">
          {label}
        </label>
        {children}
      </div>
      {/* The last two classes only matter inside a FieldRow. */}
      {hint && (
        <p id={`${id}-hint`} className="order-last col-span-full text-sm text-soft">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="order-last col-span-full text-sm text-loss">
          {error}
        </p>
      )}
    </div>
  );
}

// Takes everything an <input> takes, so it is also the field for a date: type="date".
export function TextField({
  label,
  hint,
  error,
  ...input
}: Common & Omit<ComponentProps<'input'>, Ours>) {
  const id = useId();
  const common = { label, hint, error };
  return (
    <Field id={id} {...common}>
      <input type="text" className={box} {...input} {...connect(id, common)} />
    </Field>
  );
}

// Its choices are <option> elements inside it.
export function SelectField({
  label,
  hint,
  error,
  ...select
}: Common & Omit<ComponentProps<'select'>, Ours>) {
  const id = useId();
  const common = { label, hint, error };
  return (
    <Field id={id} {...common}>
      <select className={box} {...select} {...connect(id, common)} />
    </Field>
  );
}

// Two short fields next to each other. Their hints and errors go below, over the full width, because
// half a phone is too narrow for a sentence.
export function FieldRow({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 *:contents">{children}</div>;
}