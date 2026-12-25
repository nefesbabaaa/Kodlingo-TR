import type { RankId } from '../utils/ranks';
import { RANK_TIERS } from '../utils/ranks';

interface RankBadgeProps {
  rankId: RankId;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  locked?: boolean;
  className?: string;
}

const SIZE_MAP = {
  sm: 'h-7 w-7',
  md: 'h-11 w-11',
  lg: 'h-16 w-16',
  xl: 'h-20 w-20',
} as const;

export function RankBadge({
  rankId,
  size = 'md',
  locked = false,
  className = '',
}: RankBadgeProps) {
  const tier = RANK_TIERS.find((t) => t.id === rankId) ?? RANK_TIERS[0];
  const src = `${import.meta.env.BASE_URL}ranks/${tier.id}.jpg`;

  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-lg bg-transparent ${SIZE_MAP[size]} ${className}`}
    >
      <img
        src={src}
        alt={`${tier.name} rank amblemi`}
        loading="lazy"
        className={`h-full w-full object-contain mix-blend-lighten select-none ${
          locked ? 'grayscale opacity-35' : ''
        }`}
      />
    </span>
  );
}
