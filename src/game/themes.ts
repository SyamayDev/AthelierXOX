export type BoardThemeId =
  | 'walnut-slate'
  | 'magma-obsidian'
  | 'coral-abyss'
  | 'cyber-neon'
  | 'fossil-stone'
  | 'glacier-crystal';

export type SurroundThemeId =
  | 'studio'
  | 'volcano'
  | 'underwater'
  | 'future'
  | 'prehistoric'
  | 'arctic';

export interface BoardThemeSpec {
  id: BoardThemeId;
  name: string;
  subtitle: string;
  frameHex: string;
  surfaceHex: string;
  railHex: string;
  xColor: number;
  oColor: number;
  accentHex: string;
  railMetalness: number;
  railRoughness: number;
  railEmissive?: number;
  railEmissiveIntensity?: number;
  pieceEmissiveIntensity?: number;
  surfaceRoughness: number;
  frameRoughness: number;
  socketColor: number;
  hoverColor: number;
  winBeamColor: number;
}

export interface SurroundThemeSpec {
  id: SurroundThemeId;
  name: string;
  subtitle: string;
  bgHex: string;
  fogHex: string;
  fogDensity: number;
  plinthPreviewHex: string;
  accentHex: string;
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  keyColor: number;
  keyIntensity: number;
  rimColor: number;
  rimIntensity: number;
  exposure: number;
}

export const DEFAULT_BOARD_THEME: BoardThemeId = 'walnut-slate';
export const DEFAULT_SURROUND_THEME: SurroundThemeId = 'studio';

export const BOARD_THEMES: readonly BoardThemeSpec[] = [
  {
    id: 'walnut-slate',
    name: 'Walnut & Slate',
    subtitle: 'Dark walnut tray · Brushed brass · Teal & gold',
    frameHex: '#332319',
    surfaceHex: '#1f2630',
    railHex: '#d4a853',
    xColor: 0x2dd4bf,
    oColor: 0xf59e0b,
    accentHex: '#2dd4bf',
    railMetalness: 0.92,
    railRoughness: 0.22,
    surfaceRoughness: 0.8,
    frameRoughness: 0.56,
    socketColor: 0x161c24,
    hoverColor: 0x5eead4,
    winBeamColor: 0xfef08a,
  },
  {
    id: 'magma-obsidian',
    name: 'Magma & Obsidian',
    subtitle: 'Volcanic basalt · Molten gold rails · Ember & forge',
    frameHex: '#1b1414',
    surfaceHex: '#2c1810',
    railHex: '#ff7a29',
    xColor: 0xff5a1f,
    oColor: 0xfbbf24,
    accentHex: '#ff6b2b',
    railMetalness: 0.82,
    railRoughness: 0.24,
    railEmissive: 0xd9480f,
    railEmissiveIntensity: 0.42,
    pieceEmissiveIntensity: 0.22,
    surfaceRoughness: 0.78,
    frameRoughness: 0.68,
    socketColor: 0x1a0d0a,
    hoverColor: 0xff922b,
    winBeamColor: 0xfde047,
  },
  {
    id: 'coral-abyss',
    name: 'Pearl & Abyss',
    subtitle: 'Sunlit pearl shell · Deep trench slate · Aqua & coral',
    frameHex: '#d6e3e2',
    surfaceHex: '#0d2c3e',
    railHex: '#67e8f9',
    xColor: 0x22d3ee,
    oColor: 0xfb7185,
    accentHex: '#22d3ee',
    railMetalness: 0.84,
    railRoughness: 0.2,
    railEmissive: 0x0891b2,
    railEmissiveIntensity: 0.2,
    surfaceRoughness: 0.52,
    frameRoughness: 0.34,
    socketColor: 0x08202e,
    hoverColor: 0x67e8f9,
    winBeamColor: 0xa5f3fc,
  },
  {
    id: 'cyber-neon',
    name: 'Cyber Titanium',
    subtitle: 'Carbon titanium · Circuit glass · Neon cyan & magenta',
    frameHex: '#111622',
    surfaceHex: '#0a1020',
    railHex: '#38bdf8',
    xColor: 0x22d3ee,
    oColor: 0xe879f9,
    accentHex: '#38bdf8',
    railMetalness: 0.88,
    railRoughness: 0.16,
    railEmissive: 0x0ea5e9,
    railEmissiveIntensity: 0.55,
    pieceEmissiveIntensity: 0.28,
    surfaceRoughness: 0.28,
    frameRoughness: 0.35,
    socketColor: 0x060b16,
    hoverColor: 0x38bdf8,
    winBeamColor: 0xf0abfc,
  },
  {
    id: 'fossil-stone',
    name: 'Fossil & Amber',
    subtitle: 'Carved limestone · Sandstone tablet · Jade & amber',
    frameHex: '#59503d',
    surfaceHex: '#8d7959',
    railHex: '#c29b57',
    xColor: 0x34d399,
    oColor: 0xf59e0b,
    accentHex: '#d97706',
    railMetalness: 0.55,
    railRoughness: 0.42,
    surfaceRoughness: 0.88,
    frameRoughness: 0.84,
    socketColor: 0x67573d,
    hoverColor: 0xfbbf24,
    winBeamColor: 0xfef08a,
  },
  {
    id: 'glacier-crystal',
    name: 'Glacier & Sapphire',
    subtitle: 'Frosted silver birch · Ice slate · Frost blue & aurora',
    frameHex: '#d9e7f2',
    surfaceHex: '#1f3b5c',
    railHex: '#cbd5e1',
    xColor: 0x38bdf8,
    oColor: 0x34d399,
    accentHex: '#7dd3fc',
    railMetalness: 0.92,
    railRoughness: 0.14,
    surfaceRoughness: 0.3,
    frameRoughness: 0.38,
    socketColor: 0x152b45,
    hoverColor: 0xbae6fd,
    winBeamColor: 0xa7f3d0,
  },
] as const;

export const SURROUND_THEMES: readonly SurroundThemeSpec[] = [
  {
    id: 'studio',
    name: 'Atelier Studio',
    subtitle: 'Drafting plinth · Brass calipers & inkwell',
    bgHex: '#11161d',
    fogHex: '#11161d',
    fogDensity: 0.036,
    plinthPreviewHex: '#1a212b',
    accentHex: '#2dd4bf',
    hemiSky: 0xa5c4e8,
    hemiGround: 0x1e2530,
    hemiIntensity: 0.95,
    keyColor: 0xfff1db,
    keyIntensity: 2.25,
    rimColor: 0x5eead4,
    rimIntensity: 0.85,
    exposure: 1.12,
  },
  {
    id: 'volcano',
    name: 'Gunung Merapi (Volcano)',
    subtitle: 'Glowing lava caldera · Basalt spires · Rising embers',
    bgHex: '#1a0a07',
    fogHex: '#240d08',
    fogDensity: 0.04,
    plinthPreviewHex: '#b93815',
    accentHex: '#ff6b2b',
    hemiSky: 0xff8a5b,
    hemiGround: 0x2b0b07,
    hemiIntensity: 0.98,
    keyColor: 0xffc696,
    keyIntensity: 2.25,
    rimColor: 0xff5a1f,
    rimIntensity: 1.35,
    exposure: 1.12,
  },
  {
    id: 'underwater',
    name: 'Bawah Laut (Abyssal Reef)',
    subtitle: 'Caustic seabed · Coral garden · Sunken ruin & bubbles',
    bgHex: '#052236',
    fogHex: '#072a42',
    fogDensity: 0.042,
    plinthPreviewHex: '#1b6d85',
    accentHex: '#22d3ee',
    hemiSky: 0x7dd3fc,
    hemiGround: 0x093146,
    hemiIntensity: 1.15,
    keyColor: 0xbae6fd,
    keyIntensity: 2.2,
    rimColor: 0x22d3ee,
    rimIntensity: 1.05,
    exposure: 1.1,
  },
  {
    id: 'future',
    name: 'Cyber Future',
    subtitle: 'Neon circuit deck · Holo beacons · Distant skyline',
    bgHex: '#060816',
    fogHex: '#070a1c',
    fogDensity: 0.036,
    plinthPreviewHex: '#0e1b3a',
    accentHex: '#38bdf8',
    hemiSky: 0x60a5fa,
    hemiGround: 0x1e1035,
    hemiIntensity: 0.95,
    keyColor: 0xe0f2fe,
    keyIntensity: 2.15,
    rimColor: 0xe879f9,
    rimIntensity: 1.3,
    exposure: 1.14,
  },
  {
    id: 'prehistoric',
    name: 'Jaman Purba (Prehistoric)',
    subtitle: 'Mossy terrain · Ammonite fossil, ribcage & cycad palms',
    bgHex: '#182114',
    fogHex: '#1e2818',
    fogDensity: 0.036,
    plinthPreviewHex: '#56643a',
    accentHex: '#a3e635',
    hemiSky: 0xd9f99d,
    hemiGround: 0x3b2f21,
    hemiIntensity: 1.1,
    keyColor: 0xffe8b6,
    keyIntensity: 2.35,
    rimColor: 0xf59e0b,
    rimIntensity: 0.85,
    exposure: 1.08,
  },
  {
    id: 'arctic',
    name: 'Puncak Es (Glacier)',
    subtitle: 'Fractured blue ice · Crystal bergs · Polar aurora',
    bgHex: '#0a182b',
    fogHex: '#0d2038',
    fogDensity: 0.034,
    plinthPreviewHex: '#86bedb',
    accentHex: '#7dd3fc',
    hemiSky: 0xbfe7ff,
    hemiGround: 0x142c47,
    hemiIntensity: 1.15,
    keyColor: 0xf0f9ff,
    keyIntensity: 2.2,
    rimColor: 0x34d399,
    rimIntensity: 1.05,
    exposure: 1.08,
  },
] as const;

export function isValidBoardTheme(val: unknown): val is BoardThemeId {
  return typeof val === 'string' && BOARD_THEMES.some((t) => t.id === val);
}

export function isValidSurroundTheme(val: unknown): val is SurroundThemeId {
  return typeof val === 'string' && SURROUND_THEMES.some((t) => t.id === val);
}

export function getBoardThemeSpec(id: BoardThemeId): BoardThemeSpec {
  return BOARD_THEMES.find((t) => t.id === id) ?? BOARD_THEMES[0];
}

export function getSurroundThemeSpec(id: SurroundThemeId): SurroundThemeSpec {
  return SURROUND_THEMES.find((t) => t.id === id) ?? SURROUND_THEMES[0];
}

const BOARD_STORAGE_KEY = 'atelier_oxo_board_theme';
const SURROUND_STORAGE_KEY = 'atelier_oxo_surround_theme';

export function loadSavedThemes(): { boardTheme: BoardThemeId; surroundTheme: SurroundThemeId } {
  try {
    const rawBoard = window.localStorage.getItem(BOARD_STORAGE_KEY);
    const rawSurround = window.localStorage.getItem(SURROUND_STORAGE_KEY);
    return {
      boardTheme: isValidBoardTheme(rawBoard) ? rawBoard : DEFAULT_BOARD_THEME,
      surroundTheme: isValidSurroundTheme(rawSurround) ? rawSurround : DEFAULT_SURROUND_THEME,
    };
  } catch {
    return {
      boardTheme: DEFAULT_BOARD_THEME,
      surroundTheme: DEFAULT_SURROUND_THEME,
    };
  }
}

export function saveThemes(boardTheme: BoardThemeId, surroundTheme: SurroundThemeId): void {
  try {
    window.localStorage.setItem(BOARD_STORAGE_KEY, boardTheme);
    window.localStorage.setItem(SURROUND_STORAGE_KEY, surroundTheme);
  } catch {
    // Ignore storage quota or sandbox restrictions
  }
}
