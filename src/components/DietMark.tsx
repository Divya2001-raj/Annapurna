import type { DietType } from '../types/annapurna';

interface DietMarkProps {
  diet: DietType;
  showLabel?: boolean;
}

/**
 * Authentic Indian dietary symbol (square frame with filled dot/leaf mark)
 * paired with an explicit text label so state is never communicated by color alone.
 */
export function DietMark({ diet, showLabel = true }: DietMarkProps) {
  const isNonVeg = diet === 'Non-Veg';
  const strokeColor = isNonVeg ? 'border-[#9B2C2C]' : 'border-[#266041]';
  const dotColor = isNonVeg ? 'bg-[#9B2C2C]' : 'bg-[#266041]';
  const textColor = isNonVeg ? 'text-[#822727]' : 'text-[#1F5136]';

  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${textColor}`}>
      <span
        className={`inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-[3px] border ${strokeColor}`}
        aria-hidden="true"
      >
        <span className={`h-1.5 w-1.5 rounded-full ${dotColor}`} />
      </span>
      {showLabel && <span>{diet}</span>}
    </span>
  );
}
