export const THEME_IDS = [
  'recipe-book',
  'pomodoro',
  'fresh-lavender',
  'wood-stove',
  'roasted-coffee',
  'plum-fig',
] as const;

export type ThemeId = (typeof THEME_IDS)[number];
export type ThemeMode = 'light' | 'dark';

export interface ThemeDefinition {
  browserColor: string;
  id: ThemeId;
  mode: ThemeMode;
  name: string;
}

export const DEFAULT_THEME_ID: ThemeId = 'recipe-book';

export const THEMES: readonly ThemeDefinition[] = [
  { browserColor: '#f4f0e7', id: 'recipe-book', mode: 'light', name: 'Caderno de Receitas' },
  { browserColor: '#fff3ea', id: 'pomodoro', mode: 'light', name: 'Pomodoro' },
  { browserColor: '#f4f1fa', id: 'fresh-lavender', mode: 'light', name: 'Lavanda Fresca' },
  { browserColor: '#171a16', id: 'wood-stove', mode: 'dark', name: 'Fogão a Lenha' },
  { browserColor: '#1b1512', id: 'roasted-coffee', mode: 'dark', name: 'Café Torrado' },
  { browserColor: '#1f171f', id: 'plum-fig', mode: 'dark', name: 'Ameixa e Figo' },
];

export function isThemeId(value: unknown): value is ThemeId {
  return typeof value === 'string' && (THEME_IDS as readonly string[]).includes(value);
}

export function parseThemeId(value: unknown): ThemeId | null {
  return isThemeId(value) ? value : null;
}

export function getTheme(themeId: ThemeId): ThemeDefinition {
  return THEMES.find((theme) => theme.id === themeId) ?? THEMES[0]!;
}
