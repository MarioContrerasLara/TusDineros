type Props<Value extends string> = {
  label: string;
  // In a form the label is written above it, like that of a field.
  inForm?: boolean;
  options: readonly { value: Value; label: string }[];
  value: Value;
  onChange: (value: Value) => void;
};

// A few short choices next to each other, one of them selected, such as the period of a chart. When
// there are more, or they are long, use SelectField.
export function Choice<Value extends string>(props: Props<Value>) {
  const { label, inForm, options, value, onChange } = props;
  const choice = (
    // The first word lines up with the text around it, not with the edge of its button.
    <div role="group" aria-label={label} className="-mx-3 flex flex-wrap gap-1.5">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          className="min-h-11 min-w-11 px-3 font-semibold text-soft aria-pressed:text-ink"
        >
          {option.label}
        </button>
      ))}
    </div>
  );
  if (!inForm) return choice;
  return (
    <div>
      {/* The group already has this name, so a screen reader does not need it twice. */}
      <p aria-hidden="true" className="text-sm text-soft">
        {label}
      </p>
      {choice}
    </div>
  );
}