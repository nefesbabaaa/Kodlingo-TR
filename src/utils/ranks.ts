export type RankId =
  | 'iron'
  | 'bronze'
  | 'silver'
  | 'gold'
  | 'platinum'
  | 'diamond'
  | 'ascendant'
  | 'immortal'
  | 'radiant';

export interface RankTier {
  id: RankId;
  name: string;
  englishName: string;
  minXp: number;
  /** Exclusive upper bound for tiers with sub-tiers; null for Radiant */
  maxXp: number | null;
  accentHex: string;
  secondaryHex: string;
  glowHex: string;
  hasSubTiers: boolean;
}

export interface RankInfo {
  tier: RankTier;
  tierIndex: number;
  subTier: 1 | 2 | 3 | null;
  displayName: string;
  xp: number;
  xpInStep: number;
  stepSize: number;
  xpRemaining: number;
  progressRatio: number;
  nextDisplayName: string | null;
  isMaxRank: boolean;
}

export const RANK_TIERS: RankTier[] = [
  {
    id: 'iron',
    name: 'Demir',
    englishName: 'Iron',
    minXp: 0,
    maxXp: 1200,
    accentHex: '#94A3B8',
    secondaryHex: '#475569',
    glowHex: '#64748B',
    hasSubTiers: true,
  },
  {
    id: 'bronze',
    name: 'Bronz',
    englishName: 'Bronze',
    minXp: 1200,
    maxXp: 3000,
    accentHex: '#C58B59',
    secondaryHex: '#7C4F29',
    glowHex: '#B47A4C',
    hasSubTiers: true,
  },
  {
    id: 'silver',
    name: 'Gümüş',
    englishName: 'Silver',
    minXp: 3000,
    maxXp: 5600,
    accentHex: '#E2E8F0',
    secondaryHex: '#64748B',
    glowHex: '#CBD5E1',
    hasSubTiers: true,
  },
  {
    id: 'gold',
    name: 'Altın',
    englishName: 'Gold',
    minXp: 5600,
    maxXp: 9000,
    accentHex: '#FACC15',
    secondaryHex: '#A16207',
    glowHex: '#EAB308',
    hasSubTiers: true,
  },
  {
    id: 'platinum',
    name: 'Platin',
    englishName: 'Platinum',
    minXp: 9000,
    maxXp: 13200,
    accentHex: '#22D3EE',
    secondaryHex: '#0E7490',
    glowHex: '#06B6D4',
    hasSubTiers: true,
  },
  {
    id: 'diamond',
    name: 'Elmas',
    englishName: 'Diamond',
    minXp: 13200,
    maxXp: 18400,
    accentHex: '#C084FC',
    secondaryHex: '#7E22CE',
    glowHex: '#A855F7',
    hasSubTiers: true,
  },
  {
    id: 'ascendant',
    name: 'Yücelik',
    englishName: 'Ascendant',
    minXp: 18400,
    maxXp: 25000,
    accentHex: '#34D399',
    secondaryHex: '#047857',
    glowHex: '#10B981',
    hasSubTiers: true,
  },
  {
    id: 'immortal',
    name: 'Immortal',
    englishName: 'Immortal',
    minXp: 25000,
    maxXp: 34000,
    accentHex: '#FB7185',
    secondaryHex: '#BE123C',
    glowHex: '#F43F5E',
    hasSubTiers: true,
  },
  {
    id: 'radiant',
    name: 'Radyant',
    englishName: 'Radiant',
    minXp: 34000,
    maxXp: null,
    accentHex: '#FEF08A',
    secondaryHex: '#EAB308',
    glowHex: '#FDE047',
    hasSubTiers: false,
  },
];

export function getRankInfo(rawXp: number): RankInfo {
  const xp = Math.max(0, Math.floor(Number.isFinite(rawXp) ? rawXp : 0));

  let tierIndex = 0;
  for (let i = RANK_TIERS.length - 1; i >= 0; i--) {
    if (xp >= RANK_TIERS[i].minXp) {
      tierIndex = i;
      break;
    }
  }

  const tier = RANK_TIERS[tierIndex];

  if (!tier.hasSubTiers || tier.maxXp === null) {
    return {
      tier,
      tierIndex,
      subTier: null,
      displayName: tier.name,
      xp,
      xpInStep: xp - tier.minXp,
      stepSize: 1,
      xpRemaining: 0,
      progressRatio: 1,
      nextDisplayName: null,
      isMaxRank: true,
    };
  }

  const tierSpan = tier.maxXp - tier.minXp;
  const subSpan = Math.floor(tierSpan / 3);
  const offset = xp - tier.minXp;
  const rawSubIndex = Math.min(2, Math.floor(offset / subSpan));
  const subTier = (rawSubIndex + 1) as 1 | 2 | 3;

  const stepStart = tier.minXp + rawSubIndex * subSpan;
  const stepEnd = subTier === 3 ? tier.maxXp : stepStart + subSpan;
  const stepSize = Math.max(1, stepEnd - stepStart);
  const xpInStep = Math.max(0, xp - stepStart);
  const xpRemaining = Math.max(0, stepEnd - xp);
  const progressRatio = Math.min(1, xpInStep / stepSize);

  let nextDisplayName: string;
  if (subTier < 3) {
    nextDisplayName = `${tier.name} ${subTier + 1}`;
  } else {
    const nextTier = RANK_TIERS[tierIndex + 1];
    nextDisplayName = nextTier.hasSubTiers ? `${nextTier.name} 1` : nextTier.name;
  }

  return {
    tier,
    tierIndex,
    subTier,
    displayName: `${tier.name} ${subTier}`,
    xp,
    xpInStep,
    stepSize,
    xpRemaining,
    progressRatio,
    nextDisplayName,
    isMaxRank: false,
  };
}
