export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Building extends Rect {
  color: string;
  trimColor: string;
  roofType: 'vents' | 'skylight' | 'terrace' | 'plain';
  district: string;
}

export interface Park extends Rect {
  hasPond?: boolean;
  trees: { x: number; y: number; r: number }[];
}

export interface MissionSpot {
  id: string;
  district: string;
  label: string;
  x: number;
  y: number;
  rewardCash: number;
  rewardXp: number;
  color: string;
}

export interface CashPickup {
  id: string;
  x: number;
  y: number;
  amount: number;
  collectedAt: number | null;
}

export interface TrafficCar {
  id: number;
  x: number;
  y: number;
  angle: number;
  speed: number;
  color: string;
  axis: 'h' | 'v';
  dir: 1 | -1;
  laneCoord: number;
  isPatrol?: boolean;
}

export interface CarSpec {
  id: 'sedan' | 'coupe' | 'supercar';
  name: string;
  price: number;
  maxSpeed: number;
  accel: number;
  turnSpeed: number;
  nitroPower: number;
  bodyColor: string;
  stripeColor?: string;
  description: string;
}

export const CAR_SPECS: CarSpec[] = [
  {
    id: 'sedan',
    name: 'Şehir Sedanı',
    price: 0,
    maxSpeed: 310,
    accel: 320,
    turnSpeed: 2.9,
    nitroPower: 1.45,
    bodyColor: '#3B82F6',
    description: 'Dengeli hız ve kolay kullanım.',
  },
  {
    id: 'coupe',
    name: 'Zümrüt Coupe',
    price: 450,
    maxSpeed: 385,
    accel: 420,
    turnSpeed: 3.35,
    nitroPower: 1.6,
    bodyColor: '#10B981',
    stripeColor: '#D1FAE5',
    description: 'Hızlı kalkış ve keskin viraj kabiliyeti.',
  },
  {
    id: 'supercar',
    name: 'Altın Süpercar',
    price: 1200,
    maxSpeed: 460,
    accel: 520,
    turnSpeed: 3.7,
    nitroPower: 1.8,
    bodyColor: '#EAB308',
    stripeColor: '#1C1917',
    description: 'Şehrin en hızlı aracı ve güçlü nitro.',
  },
];

export const WORLD_WIDTH = 2000;
export const WORLD_HEIGHT = 1520;
export const WATER_TOP = 1360;
export const ROAD_WIDTH = 128;
export const SIDEWALK = 20;

/** Horizontal road centers */
export const H_ROADS = [180, 560, 940, 1260];
/** Vertical road centers */
export const V_ROADS = [220, 680, 1140, 1600];

const BUILDING_PALETTES = [
  { color: '#334155', trimColor: '#475569' },
  { color: '#3F4C5E', trimColor: '#64748B' },
  { color: '#574C46', trimColor: '#78695F' },
  { color: '#2F4858', trimColor: '#3F6278' },
  { color: '#4A3F55', trimColor: '#645673' },
  { color: '#4D555E', trimColor: '#707A86' },
];

const DISTRICTS: Record<string, string> = {
  '0-0': 'Kuzey Plaza',
  '1-0': 'Teknopark',
  '2-0': 'Üniversite',
  '0-1': 'Eski Çarşı',
  '1-1': 'Merkez Park',
  '2-1': 'Finans Kule',
  '0-2': 'Sanayi',
  '1-2': 'Merkez Banka',
  '2-2': 'Liman Depo',
};

function makeSeeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
}

export interface CityLayout {
  buildings: Building[];
  parks: Park[];
  missionSpots: MissionSpot[];
  pickups: CashPickup[];
  traffic: TrafficCar[];
  playerSpawn: { x: number; y: number };
  carSpawn: { x: number; y: number; angle: number };
}

export function buildCityLayout(): CityLayout {
  const rand = makeSeeded(42069);
  const buildings: Building[] = [];
  const parks: Park[] = [];

  // City blocks lie between consecutive V_ROADS and H_ROADS
  for (let row = 0; row < H_ROADS.length - 1; row++) {
    for (let col = 0; col < V_ROADS.length - 1; col++) {
      const left = V_ROADS[col] + ROAD_WIDTH / 2 + SIDEWALK;
      const right = V_ROADS[col + 1] - ROAD_WIDTH / 2 - SIDEWALK;
      const top = H_ROADS[row] + ROAD_WIDTH / 2 + SIDEWALK;
      const bottom = H_ROADS[row + 1] - ROAD_WIDTH / 2 - SIDEWALK;
      const bw = right - left;
      const bh = bottom - top;
      const key = `${col}-${row}`;
      const district = DISTRICTS[key] ?? 'Merkez';

      // Center block is Merkez Park!
      if (row === 1 && col === 1) {
        const trees: { x: number; y: number; r: number }[] = [];
        for (let i = 0; i < 12; i++) {
          const tx = left + 28 + rand() * (bw - 56);
          const ty = top + 28 + rand() * (bh - 56);
          // Keep pond center clear
          if (Math.hypot(tx - (left + bw / 2), ty - (top + bh / 2)) > 58) {
            trees.push({ x: tx, y: ty, r: 15 + rand() * 8 });
          }
        }
        parks.push({ x: left, y: top, w: bw, h: bh, hasPond: true, trees });
        continue;
      }

      // Split each block into 2 or 3 crisp buildings with narrow alleys
      const gap = 16;
      if (rand() > 0.45) {
        const splitX = left + Math.floor(bw * (0.42 + rand() * 0.16));
        const p1 = BUILDING_PALETTES[Math.floor(rand() * BUILDING_PALETTES.length)];
        const p2 = BUILDING_PALETTES[Math.floor(rand() * BUILDING_PALETTES.length)];
        buildings.push({
          x: left,
          y: top,
          w: splitX - left - gap / 2,
          h: bh,
          ...p1,
          roofType: rand() > 0.5 ? 'vents' : 'skylight',
          district,
        });
        const splitY = top + Math.floor(bh * 0.5);
        buildings.push({
          x: splitX + gap / 2,
          y: top,
          w: right - (splitX + gap / 2),
          h: splitY - top - gap / 2,
          ...p2,
          roofType: 'terrace',
          district,
        });
        const p3 = BUILDING_PALETTES[Math.floor(rand() * BUILDING_PALETTES.length)];
        buildings.push({
          x: splitX + gap / 2,
          y: splitY + gap / 2,
          w: right - (splitX + gap / 2),
          h: bottom - (splitY + gap / 2),
          ...p3,
          roofType: rand() > 0.5 ? 'vents' : 'plain',
          district,
        });
      } else {
        const p1 = BUILDING_PALETTES[Math.floor(rand() * BUILDING_PALETTES.length)];
        const p2 = BUILDING_PALETTES[Math.floor(rand() * BUILDING_PALETTES.length)];
        const splitY = top + Math.floor(bh * (0.46 + rand() * 0.12));
        buildings.push({
          x: left,
          y: top,
          w: bw,
          h: splitY - top - gap / 2,
          ...p1,
          roofType: 'skylight',
          district,
        });
        buildings.push({
          x: left,
          y: splitY + gap / 2,
          w: bw,
          h: bottom - (splitY + gap / 2),
          ...p2,
          roofType: 'vents',
          district,
        });
      }
    }
  }

  // Add outer scenic park strip on east side of map
  parks.push({
    x: 1710,
    y: 260,
    w: 220,
    h: 920,
    trees: Array.from({ length: 14 }, (_, i) => ({
      x: 1745 + ((i * 73) % 150),
      y: 300 + i * 62,
      r: 16 + (i % 3) * 4,
    })),
  });

  // Mission beacons placed cleanly on road intersections / open plazas
  const missionSpots: MissionSpot[] = [
    {
      id: 'teknopark',
      district: 'Teknopark',
      label: 'Sunucu Kilidi',
      x: 910,
      y: 180,
      rewardCash: 220,
      rewardXp: 25,
      color: '#22C55E',
    },
    {
      id: 'finans',
      district: 'Finans Kule',
      label: 'Kasa Şifresi',
      x: 1600,
      y: 560,
      rewardCash: 300,
      rewardXp: 35,
      color: '#EAB308',
    },
    {
      id: 'park',
      district: 'Merkez Park',
      label: 'Sokak Terminali',
      x: 910,
      y: 665,
      rewardCash: 200,
      rewardXp: 20,
      color: '#38BDF8',
    },
    {
      id: 'liman',
      district: 'Liman Depo',
      label: 'Kargo Sistemi',
      x: 1370,
      y: 1260,
      rewardCash: 320,
      rewardXp: 35,
      color: '#F97316',
    },
    {
      id: 'carsi',
      district: 'Eski Çarşı',
      label: 'ATM Doğrulama',
      x: 220,
      y: 560,
      rewardCash: 250,
      rewardXp: 25,
      color: '#A855F7',
    },
  ];

  // Cash briefcases along roads
  const pickups: CashPickup[] = [
    { id: 'c1', x: 450, y: 180, amount: 40, collectedAt: null },
    { id: 'c2', x: 1370, y: 180, amount: 50, collectedAt: null },
    { id: 'c3', x: 220, y: 370, amount: 40, collectedAt: null },
    { id: 'c4', x: 680, y: 370, amount: 50, collectedAt: null },
    { id: 'c5', x: 1140, y: 370, amount: 40, collectedAt: null },
    { id: 'c6', x: 450, y: 560, amount: 50, collectedAt: null },
    { id: 'c7', x: 1370, y: 560, amount: 60, collectedAt: null },
    { id: 'c8', x: 680, y: 1100, amount: 50, collectedAt: null },
    { id: 'c9', x: 1600, y: 1100, amount: 60, collectedAt: null },
    { id: 'c10', x: 450, y: 1260, amount: 75, collectedAt: null },
    { id: 'c11', x: 910, y: 1260, amount: 75, collectedAt: null },
    { id: 'c12', x: 1140, y: 940, amount: 50, collectedAt: null },
  ];

  // Ambient cruising traffic cars + 1 gentle patrol car
  const traffic: TrafficCar[] = [
    { id: 1, x: 350, y: 180 + 30, angle: 0, speed: 105, color: '#94A3B8', axis: 'h', dir: 1, laneCoord: 180 + 30 },
    { id: 2, x: 1450, y: 560 - 30, angle: Math.PI, speed: 115, color: '#F43F5E', axis: 'h', dir: -1, laneCoord: 560 - 30 },
    { id: 3, x: 140, y: 940 + 30, angle: 0, speed: 100, color: '#F59E0B', axis: 'h', dir: 1, laneCoord: 940 + 30 },
    { id: 4, x: 1200, y: 1260 - 30, angle: Math.PI, speed: 110, color: '#CBD5E1', axis: 'h', dir: -1, laneCoord: 1260 - 30 },
    { id: 5, x: 220 + 30, y: 400, angle: Math.PI / 2, speed: 95, color: '#60A5FA', axis: 'v', dir: 1, laneCoord: 220 + 30 },
    { id: 6, x: 1140 - 30, y: 780, angle: -Math.PI / 2, speed: 115, color: '#34D399', axis: 'v', dir: -1, laneCoord: 1140 - 30 },
    { id: 7, x: 1600 + 30, y: 310, angle: Math.PI / 2, speed: 125, color: '#E2E8F0', axis: 'v', dir: 1, laneCoord: 1600 + 30, isPatrol: true },
  ];

  return {
    buildings,
    parks,
    missionSpots,
    pickups,
    traffic,
    playerSpawn: { x: 680 - 68, y: 940 },
    carSpawn: { x: 680 + 32, y: 940 + 30, angle: 0 },
  };
}

export function circleIntersectsRect(cx: number, cy: number, r: number, rect: Rect): boolean {
  const closestX = Math.max(rect.x, Math.min(cx, rect.x + rect.w));
  const closestY = Math.max(rect.y, Math.min(cy, rect.y + rect.h));
  const dx = cx - closestX;
  const dy = cy - closestY;
  return dx * dx + dy * dy < r * r;
}

export function isPointBlocked(x: number, y: number, r: number, buildings: Building[]): boolean {
  if (x < r + 24 || x > WORLD_WIDTH - r - 24) return true;
  if (y < r + 24 || y > WATER_TOP - r - 12) return true;
  for (const b of buildings) {
    if (circleIntersectsRect(x, y, r, b)) return true;
  }
  return false;
}

export function getDistrictName(x: number, y: number): string {
  if (y > WATER_TOP - 80) return 'Sahil Yolu';
  if (x > 1680) return 'Doğu Parkı';
  const col = x < V_ROADS[1] ? 0 : x < V_ROADS[2] ? 1 : 2;
  const row = y < H_ROADS[1] ? 0 : y < H_ROADS[2] ? 1 : 2;
  return DISTRICTS[`${col}-${row}`] ?? 'Şehir Merkezi';
}
