export interface PlanetConfig {
  level: number;
  name: string;
  color: number;
  radius: number;
  // 외부 이미지 에셋 경로 (선택). 지정하면 색 원 대신 이 이미지를 사용.
  // 예: "assets/planets/mercury.png" → public/assets/planets/mercury.png 로드.
  textureUrl?: string;
}

// 외부 PNG 에셋은 일단 보류. 나중에 textureUrl 채우면 자동으로 다시 사용됨.
export const PLANETS: PlanetConfig[] = [
  { level: 1, name: "수성",   color: 0xaaaaaa, radius: 22 },
  { level: 2, name: "화성",   color: 0xcc6644, radius: 30 },
  { level: 3, name: "금성",   color: 0xddaa44, radius: 40 },
  { level: 4, name: "지구",   color: 0x4488ee, radius: 52 },
  { level: 5, name: "해왕성", color: 0x2244aa, radius: 65 },
  { level: 6, name: "천왕성", color: 0x88ddee, radius: 80 },
  { level: 7, name: "토성",   color: 0xddbb55, radius: 95 },
  { level: 8, name: "목성",   color: 0xcc9966, radius: 110 },
  { level: 9, name: "태양",   color: 0xffdd44, radius: 130 },
];

export const MAX_LEVEL = PLANETS.length;
export const DROPPABLE_LEVELS = 3;

export function getPlanet(level: number): PlanetConfig {
  return PLANETS[level - 1];
}

export function randomDroppableLevel(): number {
  return Math.floor(Math.random() * DROPPABLE_LEVELS) + 1;
}

export const LAYOUT = {
  canvasWidth: 480,
  canvasHeight: 720,
  boxLeft: 40,
  boxRight: 440,
  boxTop: 120,
  boxBottom: 710,
  // 데드라인: 박스 상단보다 살짝 아래. 행성이 이 라인 위에 2초 이상 머물면 게임오버.
  deadlineY: 180,
  dropY: 80,
  wallThickness: 10,
} as const;

export const HIGH_SCORE_KEY = "planet-merge-high-score";
export const DEADLINE_GRACE_MS = 2000;
