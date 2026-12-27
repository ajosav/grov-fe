import {cn} from '../utils/cn';
import {formatNaira, type FormatNairaOptions} from '../utils/money';

export interface MoneyProps extends FormatNairaOptions {
  /** Integer kobo from the API. Never compute totals in the client. */
  kobo: number;
  className?: string;
}

/** Kobo is greyed so the naira reads first (Figma "Money"). */
export function Money({kobo, className, ...options}: MoneyProps) {
  const [whole, decimals] = formatNaira(kobo, options).split('.');
  return (
    <span data-money className={cn('tabular whitespace-nowrap', className)}>
      {whole}
      {decimals ? <span className="opacity-60">.{decimals}</span> : null}
    </span>
  );
}
