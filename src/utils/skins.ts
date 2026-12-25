export type HatId =
  | 'headphones'
  | 'cap'
  | 'beanie'
  | 'champion_crown'
  | 'champion_laurel'
  | 'none';

export type OutfitId =
  | 'hoodie'
  | 'jersey'
  | 'champion_jersey'
  | 'suit'
  | 'champion_robe';

export type ThemeId =
  | 'default'
  | 'cyber_cyan'
  | 'champion_gold'
  | 'champion_obsidian';

export interface SkinItemMeta<T extends string> {
  id: T;
  name: string;
  description: string;
  exclusive?: boolean;
  unlockRequirement?: string;
}

export const HAT_ITEMS: SkinItemMeta<HatId>[] = [
  {
    id: 'headphones',
    name: 'Oyuncu Kulaklığı',
    description: 'KodLingo kapağındaki klasik kulaklık.',
  },
  {
    id: 'cap',
    name: 'Ters Şapka',
    description: 'Sade sportif kep.',
  },
  {
    id: 'beanie',
    name: 'Örgü Bere',
    description: 'Minimalist yazılımcı beresi.',
  },
  {
    id: 'champion_crown',
    name: 'Şampiyonlar Tacı',
    description: 'Zümrüt taşlı altın zafer tacı.',
    exclusive: true,
    unlockRequirement: 'Şampiyonlar Ligi 1.si',
  },
  {
    id: 'champion_laurel',
    name: 'Zafer Defne Çelengi',
    description: 'Turnuva birincilerine özel altın çelenk.',
    exclusive: true,
    unlockRequirement: 'Şampiyonlar Ligi 1.si',
  },
  {
    id: 'none',
    name: 'Şapkasız',
    description: 'Sade baykuş görünümü.',
  },
];

export const OUTFIT_ITEMS: SkinItemMeta<OutfitId>[] = [
  {
    id: 'hoodie',
    name: 'KodLingo Hoodie',
    description: 'Göğsünde </> bulunan klasik kapüşonlu.',
  },
  {
    id: 'jersey',
    name: 'Ülke Forması',
    description: 'Seçtiğin ülkenin bayraklı çubuklu forması.',
  },
  {
    id: 'champion_jersey',
    name: 'Altın Şampiyon Forması',
    description: 'Seçtiğin ülkenin altın yıldızlı şampiyon sürümü.',
    exclusive: true,
    unlockRequirement: 'Şampiyonlar Ligi 1.si',
  },
  {
    id: 'suit',
    name: 'Takım Elbise',
    description: 'Zümrüt kravatlı klasik takım.',
  },
  {
    id: 'champion_robe',
    name: 'Şampiyon Pelerini',
    description: 'Altın omuzluklu ve madalyonlu zafer pelerini.',
    exclusive: true,
    unlockRequirement: 'Şampiyonlar Ligi 1.si',
  },
];

export const THEME_ITEMS: (SkinItemMeta<ThemeId> & { previewHex: string; secondaryHex: string })[] = [
  {
    id: 'default',
    name: 'Gece Lacivert',
    description: 'KodLingo’nun klasik koyu lacivert-yeşil teması.',
    previewHex: '#0D1E2C',
    secondaryHex: '#22C55E',
  },
  {
    id: 'cyber_cyan',
    name: 'Kuzey Mavisi',
    description: 'Derin çelik mavi yüzeyler ve açık mavi vurgu.',
    previewHex: '#0E1D31',
    secondaryHex: '#38BDF8',
  },
  {
    id: 'champion_gold',
    name: 'Şampiyonlar Altını',
    description: 'Sıcak kömür yüzeyler ve altın turnuva vurgusu.',
    exclusive: true,
    unlockRequirement: 'Şampiyonlar Ligi 1.si',
    previewHex: '#1C170E',
    secondaryHex: '#EAB308',
  },
  {
    id: 'champion_obsidian',
    name: 'Obsidyen Zümrüt',
    description: 'Mat siyah yüzeyler ve keskin zümrüt vurgusu.',
    exclusive: true,
    unlockRequirement: 'Şampiyonlar Ligi 1.si',
    previewHex: '#12151A',
    secondaryHex: '#10B981',
  },
];

export interface SkinState {
  hatId: HatId;
  outfitId: OutfitId;
  themeId: ThemeId;
  countryCode: string;
  championUnlocked: boolean;
  championWins: number;
  claimedChampionWeeks: string[];
}

export const SKIN_STORAGE_KEY = 'kodlingo_skin_v1';

export function createDefaultSkin(): SkinState {
  return {
    hatId: 'headphones',
    outfitId: 'jersey',
    themeId: 'default',
    countryCode: 'TR',
    championUnlocked: false,
    championWins: 0,
    claimedChampionWeeks: [],
  };
}

export function isHatId(value: unknown): value is HatId {
  return (
    value === 'headphones' ||
    value === 'cap' ||
    value === 'beanie' ||
    value === 'champion_crown' ||
    value === 'champion_laurel' ||
    value === 'none'
  );
}

export function isOutfitId(value: unknown): value is OutfitId {
  return (
    value === 'hoodie' ||
    value === 'jersey' ||
    value === 'champion_jersey' ||
    value === 'suit' ||
    value === 'champion_robe'
  );
}

export function isThemeId(value: unknown): value is ThemeId {
  return (
    value === 'default' ||
    value === 'cyber_cyan' ||
    value === 'champion_gold' ||
    value === 'champion_obsidian'
  );
}

export function isHatUnlocked(hatId: HatId, skin: SkinState): boolean {
  if (hatId === 'champion_crown' || hatId === 'champion_laurel') {
    return skin.championUnlocked;
  }
  return true;
}

export function isOutfitUnlocked(outfitId: OutfitId, skin: SkinState): boolean {
  if (outfitId === 'champion_robe' || outfitId === 'champion_jersey') {
    return skin.championUnlocked;
  }
  return true;
}

export function isThemeUnlocked(themeId: ThemeId, skin: SkinState): boolean {
  if (themeId === 'champion_gold' || themeId === 'champion_obsidian') {
    return skin.championUnlocked;
  }
  return true;
}

export function claimChampionRewards(skin: SkinState, weekId: string): SkinState {
  if (skin.claimedChampionWeeks.includes(weekId)) {
    return {
      ...skin,
      championUnlocked: true,
    };
  }
  return {
    ...skin,
    championUnlocked: true,
    championWins: skin.championWins + 1,
    claimedChampionWeeks: [...skin.claimedChampionWeeks, weekId],
  };
}

export function lockChampionRewards(skin: SkinState): SkinState {
  const lockedHat = skin.hatId === 'champion_crown' || skin.hatId === 'champion_laurel';
  const lockedOutfit = skin.outfitId === 'champion_robe' || skin.outfitId === 'champion_jersey';
  const lockedTheme = skin.themeId === 'champion_gold' || skin.themeId === 'champion_obsidian';

  return {
    ...skin,
    hatId: lockedHat ? 'headphones' : skin.hatId,
    outfitId: lockedOutfit ? 'jersey' : skin.outfitId,
    themeId: lockedTheme ? 'default' : skin.themeId,
    championUnlocked: false,
  };
}

export function loadSkin(): SkinState {
  if (typeof window === 'undefined') return createDefaultSkin();
  try {
    const raw = window.localStorage.getItem(SKIN_STORAGE_KEY);
    if (!raw) return createDefaultSkin();
    const parsed = JSON.parse(raw) as Partial<SkinState>;
    const championUnlocked = Boolean(parsed.championUnlocked);
    const validHats = new Set<HatId>([
      'headphones',
      'cap',
      'beanie',
      'champion_crown',
      'champion_laurel',
      'none',
    ]);
    const validOutfits = new Set<OutfitId>([
      'hoodie',
      'jersey',
      'champion_jersey',
      'suit',
      'champion_robe',
    ]);
    const validThemes = new Set<ThemeId>([
      'default',
      'cyber_cyan',
      'champion_gold',
      'champion_obsidian',
    ]);

    let hatId: HatId =
      typeof parsed.hatId === 'string' && validHats.has(parsed.hatId as HatId)
        ? (parsed.hatId as HatId)
        : 'headphones';
    if ((hatId === 'champion_crown' || hatId === 'champion_laurel') && !championUnlocked) {
      hatId = 'headphones';
    }

    let outfitId: OutfitId =
      typeof parsed.outfitId === 'string' && validOutfits.has(parsed.outfitId as OutfitId)
        ? (parsed.outfitId as OutfitId)
        : 'jersey';
    if ((outfitId === 'champion_robe' || outfitId === 'champion_jersey') && !championUnlocked) {
      outfitId = 'jersey';
    }

    let themeId: ThemeId =
      typeof parsed.themeId === 'string' && validThemes.has(parsed.themeId as ThemeId)
        ? (parsed.themeId as ThemeId)
        : 'default';
    if ((themeId === 'champion_gold' || themeId === 'champion_obsidian') && !championUnlocked) {
      themeId = 'default';
    }

    return {
      hatId,
      outfitId,
      themeId,
      countryCode:
        typeof parsed.countryCode === 'string' && parsed.countryCode.length >= 2
          ? parsed.countryCode
          : 'TR',
      championUnlocked,
      championWins:
        typeof parsed.championWins === 'number' && parsed.championWins >= 0
          ? Math.floor(parsed.championWins)
          : 0,
      claimedChampionWeeks: Array.isArray(parsed.claimedChampionWeeks)
        ? parsed.claimedChampionWeeks.filter((w): w is string => typeof w === 'string')
        : [],
    };
  } catch {
    return createDefaultSkin();
  }
}

export function saveSkin(skin: SkinState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SKIN_STORAGE_KEY, JSON.stringify(skin));
  } catch {
    // Ignore storage quota issues
  }
}

export function applyThemeToDocument(themeId: ThemeId): void {
  if (typeof document === 'undefined') return;
  document.documentElement.setAttribute('data-kod-theme', themeId);
}
