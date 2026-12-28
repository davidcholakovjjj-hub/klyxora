import type { ThemeTier } from '../utils/formatting.ts';

export type WorldArchetype = 'prism' | 'cyber' | 'voxel' | 'cosmos' | 'alpine' | 'ocean' | 'sakura';

export interface ThemeDef {
  id: string;
  name: string;
  category: string;
  tier: ThemeTier;
  world: WorldArchetype;
  bg: string;
  primary: string;
  secondary: string;
  text: string;
  isLight: boolean;
}

export const THEMES: ThemeDef[] = [
  {
    "id": "carbon",
    "name": "Carbon",
    "category": "Core",
    "tier": "free",
    "world": "prism",
    "bg": "#09090b",
    "primary": "#C084FC",
    "secondary": "#67E8F9",
    "text": "#F8FAFC",
    "isLight": false
  },
  {
    "id": "forest",
    "name": "Forest",
    "category": "Nature",
    "tier": "free",
    "world": "alpine",
    "bg": "#070D0A",
    "primary": "#2E7D5B",
    "secondary": "#6EE7B7",
    "text": "#ECFDF5",
    "isLight": false
  },
  {
    "id": "winter",
    "name": "Winter",
    "category": "Nature",
    "tier": "free",
    "world": "alpine",
    "bg": "#080E17",
    "primary": "#0284C7",
    "secondary": "#38BDF8",
    "text": "#F0F9FF",
    "isLight": false
  },
  {
    "id": "summer",
    "name": "Summer",
    "category": "Nature",
    "tier": "free",
    "world": "sakura",
    "bg": "#120B07",
    "primary": "#D97706",
    "secondary": "#F59E0B",
    "text": "#FFFBEB",
    "isLight": false
  },
  {
    "id": "beach",
    "name": "Beach",
    "category": "Nature",
    "tier": "free",
    "world": "ocean",
    "bg": "#051014",
    "primary": "#0D9488",
    "secondary": "#2DD4BF",
    "text": "#F0FDFA",
    "isLight": false
  },
  {
    "id": "everest",
    "name": "Everest",
    "category": "Nature",
    "tier": "free",
    "world": "alpine",
    "bg": "#0B0D10",
    "primary": "#3B82F6",
    "secondary": "#E2E8F0",
    "text": "#F8FAFC",
    "isLight": false
  },
  {
    "id": "fortnite",
    "name": "Fortnite",
    "category": "Gaming",
    "tier": "free",
    "world": "voxel",
    "bg": "#0B081C",
    "primary": "#06B6D4",
    "secondary": "#FACC15",
    "text": "#F0FDFA",
    "isLight": false
  },
  {
    "id": "minecraft",
    "name": "Minecraft",
    "category": "Gaming",
    "tier": "free",
    "world": "voxel",
    "bg": "#0C0D0E",
    "primary": "#22C55E",
    "secondary": "#EF4444",
    "text": "#F0FDF4",
    "isLight": false
  },
  {
    "id": "gta6",
    "name": "GTA VI",
    "category": "Gaming",
    "tier": "premium",
    "world": "cyber",
    "bg": "#0E0714",
    "primary": "#F43F5E",
    "secondary": "#14B8A6",
    "text": "#FFF1F2",
    "isLight": false
  },
  {
    "id": "anime",
    "name": "Anime",
    "category": "Mood",
    "tier": "free",
    "world": "sakura",
    "bg": "#090812",
    "primary": "#EC4899",
    "secondary": "#F472B6",
    "text": "#FDF2F8",
    "isLight": false
  },
  {
    "id": "cyberpunk",
    "name": "Cyberpunk",
    "category": "Sci-Fi",
    "tier": "free",
    "world": "cyber",
    "bg": "#0A0A0E",
    "primary": "#EAB308",
    "secondary": "#06B6D4",
    "text": "#FEFCE8",
    "isLight": false
  },
  {
    "id": "matrix",
    "name": "Matrix",
    "category": "Sci-Fi",
    "tier": "free",
    "world": "cyber",
    "bg": "#030504",
    "primary": "#16A34A",
    "secondary": "#4ADE80",
    "text": "#DCFCE7",
    "isLight": false
  },
  {
    "id": "vampire",
    "name": "Vampire",
    "category": "Mood",
    "tier": "free",
    "world": "prism",
    "bg": "#0D0507",
    "primary": "#E11D48",
    "secondary": "#D97706",
    "text": "#FFF1F2",
    "isLight": false
  },
  {
    "id": "sakura_light",
    "name": "Sakura Light",
    "category": "Light",
    "tier": "free",
    "world": "sakura",
    "bg": "#FAF7F5",
    "primary": "#BE185D",
    "secondary": "#DB2777",
    "text": "#1C1917",
    "isLight": true
  },
  {
    "id": "desert",
    "name": "Desert",
    "category": "Nature",
    "tier": "free",
    "world": "alpine",
    "bg": "#120D08",
    "primary": "#EA580C",
    "secondary": "#FDE68A",
    "text": "#FFF7ED",
    "isLight": false
  },
  {
    "id": "aurora",
    "name": "Aurora",
    "category": "Nature",
    "tier": "premium",
    "world": "alpine",
    "bg": "#050B14",
    "primary": "#10B981",
    "secondary": "#818CF8",
    "text": "#ECFDF5",
    "isLight": false
  },
  {
    "id": "royalgold",
    "name": "Royal Gold",
    "category": "Luxury",
    "tier": "deluxe",
    "world": "prism",
    "bg": "#0C0A06",
    "primary": "#CA8A04",
    "secondary": "#FDE047",
    "text": "#FEFCE8",
    "isLight": false
  },
  {
    "id": "neonnoir",
    "name": "Neon Noir",
    "category": "Sci-Fi",
    "tier": "premium",
    "world": "cyber",
    "bg": "#08040F",
    "primary": "#D946EF",
    "secondary": "#22D3EE",
    "text": "#FDF4FF",
    "isLight": false
  },
  {
    "id": "deepocean",
    "name": "Deep Ocean",
    "category": "Nature",
    "tier": "premium",
    "world": "ocean",
    "bg": "#030A12",
    "primary": "#1D4ED8",
    "secondary": "#67E8F9",
    "text": "#ECFEFF",
    "isLight": false
  },
  {
    "id": "diamond",
    "name": "Diamond",
    "category": "Luxury",
    "tier": "deluxe",
    "world": "prism",
    "bg": "#070B12",
    "primary": "#38BDF8",
    "secondary": "#E0F2FE",
    "text": "#F0F9FF",
    "isLight": false
  },
  {
    "id": "inferno",
    "name": "Inferno",
    "category": "Mood",
    "tier": "premium",
    "world": "alpine",
    "bg": "#0F0605",
    "primary": "#EF4444",
    "secondary": "#FB923C",
    "text": "#FFF7ED",
    "isLight": false
  },
  {
    "id": "galaxy",
    "name": "Galaxy",
    "category": "Sci-Fi",
    "tier": "premium",
    "world": "cosmos",
    "bg": "#06030F",
    "primary": "#8B5CF6",
    "secondary": "#F0ABFC",
    "text": "#FAF5FF",
    "isLight": false
  },
  {
    "id": "rosegold",
    "name": "Rose Gold",
    "category": "Luxury",
    "tier": "premium",
    "world": "prism",
    "bg": "#0E0709",
    "primary": "#E8A0A0",
    "secondary": "#FDE2E4",
    "text": "#FFF1F2",
    "isLight": false
  },
  {
    "id": "emerald",
    "name": "Emerald",
    "category": "Luxury",
    "tier": "premium",
    "world": "prism",
    "bg": "#04100B",
    "primary": "#059669",
    "secondary": "#6EE7B7",
    "text": "#ECFDF5",
    "isLight": false
  },
  {
    "id": "obsidian",
    "name": "Obsidian",
    "category": "Core",
    "tier": "free",
    "world": "prism",
    "bg": "#050505",
    "primary": "#71717A",
    "secondary": "#FAFAFA",
    "text": "#FAFAFA",
    "isLight": false
  },
  {
    "id": "mint",
    "name": "Mint",
    "category": "Core",
    "tier": "free",
    "world": "ocean",
    "bg": "#04120E",
    "primary": "#14B8A6",
    "secondary": "#99F6E4",
    "text": "#F8FAFC",
    "isLight": false
  },
  {
    "id": "slate",
    "name": "Slate",
    "category": "Core",
    "tier": "free",
    "world": "prism",
    "bg": "#0B0E14",
    "primary": "#64748B",
    "secondary": "#CBD5E1",
    "text": "#F8FAFC",
    "isLight": false
  },
  {
    "id": "cherry",
    "name": "Cherry",
    "category": "Mood",
    "tier": "free",
    "world": "sakura",
    "bg": "#14060A",
    "primary": "#E11D48",
    "secondary": "#FDA4AF",
    "text": "#F8FAFC",
    "isLight": false
  },
  {
    "id": "lavender",
    "name": "Lavender",
    "category": "Mood",
    "tier": "free",
    "world": "cosmos",
    "bg": "#0C0814",
    "primary": "#A78BFA",
    "secondary": "#DDD6FE",
    "text": "#F8FAFC",
    "isLight": false
  },
  {
    "id": "copper",
    "name": "Copper",
    "category": "Luxury",
    "tier": "free",
    "world": "prism",
    "bg": "#120904",
    "primary": "#EA580C",
    "secondary": "#FDBA74",
    "text": "#F8FAFC",
    "isLight": false
  },
  {
    "id": "arctic",
    "name": "Arctic",
    "category": "Nature",
    "tier": "free",
    "world": "alpine",
    "bg": "#06101A",
    "primary": "#0EA5E9",
    "secondary": "#BAE6FD",
    "text": "#F8FAFC",
    "isLight": false
  },
  {
    "id": "prism",
    "name": "Prism",
    "category": "Sci-Fi",
    "tier": "premium",
    "world": "prism",
    "bg": "#07040E",
    "primary": "#EC4899",
    "secondary": "#67E8F9",
    "text": "#F8FAFC",
    "isLight": false
  },
  {
    "id": "nebula",
    "name": "Nebula",
    "category": "Sci-Fi",
    "tier": "premium",
    "world": "cosmos",
    "bg": "#08040F",
    "primary": "#7C3AED",
    "secondary": "#FCD34D",
    "text": "#F8FAFC",
    "isLight": false
  },
  {
    "id": "win95",
    "name": "Win95",
    "category": "Retro",
    "tier": "free",
    "world": "voxel",
    "bg": "#003838",
    "primary": "#008080",
    "secondary": "#C0C0C0",
    "text": "#F8FAFC",
    "isLight": false
  },
  {
    "id": "winxp",
    "name": "WinXP",
    "category": "Retro",
    "tier": "free",
    "world": "alpine",
    "bg": "#0A2A6B",
    "primary": "#2B6CE0",
    "secondary": "#7BD148",
    "text": "#F8FAFC",
    "isLight": false
  },
  {
    "id": "gtasa",
    "name": "GTA SA",
    "category": "Retro",
    "tier": "free",
    "world": "cyber",
    "bg": "#0C0E0B",
    "primary": "#E8861E",
    "secondary": "#7CB342",
    "text": "#F8FAFC",
    "isLight": false
  },
  {
    "id": "frutiger",
    "name": "Frutiger Aero",
    "category": "Retro",
    "tier": "free",
    "world": "ocean",
    "bg": "#052F3B",
    "primary": "#29B6F6",
    "secondary": "#9CCC65",
    "text": "#F8FAFC",
    "isLight": false
  },
  {
    "id": "linux",
    "name": "Linux",
    "category": "Retro",
    "tier": "free",
    "world": "cyber",
    "bg": "#0B0F0B",
    "primary": "#4AF626",
    "secondary": "#B4F9A5",
    "text": "#F8FAFC",
    "isLight": false
  },
  {
    "id": "sakura",
    "name": "Sakura",
    "category": "Mood",
    "tier": "free",
    "world": "sakura",
    "bg": "#140A10",
    "primary": "#F472B6",
    "secondary": "#FBCFE8",
    "text": "#FFF1F7",
    "isLight": false
  },
  {
    "id": "christmas",
    "name": "Christmas",
    "category": "Seasonal",
    "tier": "free",
    "world": "alpine",
    "bg": "#0A140E",
    "primary": "#DC2626",
    "secondary": "#86EFAC",
    "text": "#F8FAFC",
    "isLight": false
  },
  {
    "id": "newyear",
    "name": "New Year",
    "category": "Seasonal",
    "tier": "free",
    "world": "cosmos",
    "bg": "#07060F",
    "primary": "#FACC15",
    "secondary": "#F0ABFC",
    "text": "#F8FAFC",
    "isLight": false
  },
  {
    "id": "space",
    "name": "Space",
    "category": "Sci-Fi",
    "tier": "free",
    "world": "cosmos",
    "bg": "#05070D",
    "primary": "#F97316",
    "secondary": "#E2E8F0",
    "text": "#F8FAFC",
    "isLight": false
  }
];

export const THEME_MAP: Record<string, ThemeDef> = Object.fromEntries(THEMES.map((t) => [t.id, t]));

export function getTheme(id?: string): ThemeDef {
  return (id && THEME_MAP[id]) || THEME_MAP.carbon;
}
