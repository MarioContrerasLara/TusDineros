type Option<Value extends string> = {
  value: Value;
  label: string;
  // Shown instead of the label where there is little room.
  short?: string;
  // The language of the label, when it is not the language of the page.
  lang?: string;
};

type Props<Value extends string> = {
  label: string;
  options: readonly Option<Value>[];
  value: Value;
  onChange: (value: Value) => void;
  short?: boolean;
};

// A few choices next to each other, one of them selected. For more than four, use SelectField.
export function Choice<Value extends string>(props: Props<Value>) {
  const { label, options, value, onChange, short = false } = props;
  return (
    <div
      role="group"
      aria-label={label}
      className="flex max-w-full gap-1 rounded-[10px] bg-panel p-1"
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          lang={option.lang}
          aria-label={short ? `${option.short}, ${option.label}` : undefined}
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          className="min-h-11 rounded-[7px] px-3 text-[0.9375rem] font-medium text-soft sm:px-4 aria-pressed:bg-background aria-pressed:font-semibold aria-pressed:text-ink aria-pressed:shadow-sm"
        >
          {short ? option.short : option.label}
        </button>
      ))}
    </div>
  );
}