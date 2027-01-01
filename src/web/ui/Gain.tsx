import { useFormat } from '../language/format';

type Props = {
  // Exact decimals as text: '-82.20' is a loss.
  amount: string;
  // The same gain as a fraction: '0.163' is 16.3%.
  percentage?: string;
};

// The colour and the arrow follow the sign that is shown, so they can never disagree with it.
function colour(shown: string) {
  if (shown.startsWith('+')) return 'text-gain';
  if (shown.startsWith('−')) return 'text-loss';
  return '';
}

const withArrow = (shown: string) => shown.replace('+', '▲ ').replace('−', '▼ ');

// A gain or a loss, with its percentage below.
export function Gain({ amount, percentage }: Props) {
  const format = useFormat();
  const shown = format.gain(amount);
  return (
    <span className={`font-semibold whitespace-nowrap ${colour(shown)}`}>
      {shown}
      {percentage && (
        <span className="block text-[0.8125rem] font-medium">
          <PercentageGain percentage={percentage} />
        </span>
      )}
    </span>
  );
}

// Only the percentage of a gain or a loss: ▲ 16.3%.
export function PercentageGain({ percentage }: { percentage: string }) {
  const format = useFormat();
  const shown = format.percentageGain(percentage);
  return (
    <span className={`whitespace-nowrap ${colour(shown)}`}>
      <span aria-hidden="true">{withArrow(shown)}</span>
      {/* A screen reader says the sign instead of the name of the arrow. */}
      <span className="sr-only">{shown}</span>
    </span>
  );
}