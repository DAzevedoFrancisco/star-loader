import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import { palettes, resolveTheme, type ColorPalette } from '../theme';
import type { ResolvedTheme, ThemeId } from '../types';
import { useApp } from './AppContext';

type ThemeContextValue = {
  colors: ColorPalette;
  themeId: ThemeId;
  resolvedTheme: ResolvedTheme;
  isDark: boolean;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const { settings } = useApp();
  const scheme = useColorScheme();
  const value = useMemo(() => {
    const resolvedTheme = resolveTheme(settings.theme, scheme);
    return {
      colors: palettes[resolvedTheme],
      themeId: settings.theme,
      resolvedTheme,
      isDark: resolvedTheme === 'dark',
    };
  }, [settings.theme, scheme]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme deve ser usado dentro de ThemeProvider');
  return ctx;
}
