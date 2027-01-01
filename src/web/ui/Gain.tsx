import { useFormat } from '../language/format';

type Props = {
  // Exact decimals as text: '-82.20' is a loss.
  amount: string;
  // The same gain as a fraction: '0.163' is 16.3%.
  percentage?: string;
};

// The colour and the arrow follow the sign that is shown, so they can never disagree with it.
function look(shown: string) {
  if (shown.startsWith('+')) return { colour: 'text-gain', arrow: '▲ ' };
  if (shown.startsWith('−')) return { colour: 'text-loss', arrow: '▼ ' };
  return { colour: '', arrow: '' };
}

// A gain or a loss, with its percentage below.
export function Gain({ amount, percentage }: Props) {
  const format = useFormat();
  const shown = format.gain(amount);
  const { colour, arrow } = look(shown);
  return (
    <span className={`font-semibold whitespace-nowrap ${colour}`}>
      {shown}
      {percentage && (
        <span className="block text-xs font-normal md:text-sm">
          <span aria-hidden="true">{arrow}</span>
          {format.percentageGain(percentage)}
        </span>
      )}
    </span>
  );
}