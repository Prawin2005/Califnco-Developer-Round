import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const DARK_MODE_KEY = 'califnco_dark_mode';

export const LIGHT_COLORS = {
  isDark: false,
  primary: '#0284C7',
  deepBlue: '#0369A1',
  accent: '#0EA5E9',
  background: '#F0F9FF',
  card: '#FFFFFF',
  surfaceMuted: '#F8FAFC',
  border: '#DBEAFE',
  inputBorder: '#CBD5E1',
  text: '#0F172A',
  textMuted: '#475569',
  badgeOkBg: '#DCFCE7',
  badgeOkText: '#166534',
  badgeWarnBg: '#FEF3C7',
  badgeWarnText: '#92400E',
  badgeErrBg: '#FEE2E2',
  badgeErrText: '#991B1B',
  badgeBlueBg: '#E0F2FE',
  badgeBlueText: '#075985',
};

export const DARK_COLORS = {
  isDark: true,
  primary: '#38BDF8',
  deepBlue: '#0EA5E9',
  accent: '#0284C7',
  background: '#0B1120',
  card: '#111827',
  surfaceMuted: '#1E293B',
  border: '#1E293B',
  inputBorder: '#334155',
  text: '#F8FAFC',
  textMuted: '#94A3B8',
  badgeOkBg: '#064E3B',
  badgeOkText: '#6EE7B7',
  badgeWarnBg: '#78350F',
  badgeWarnText: '#FDE68A',
  badgeErrBg: '#7F1D1D',
  badgeErrText: '#FECACA',
  badgeBlueBg: '#0C4A6E',
  badgeBlueText: '#BAE6FD',
};

const ThemeContext = createContext({
  colors: LIGHT_COLORS,
  isDark: false,
  setDarkMode: () => {},
});

export function ThemeProvider({ children }) {
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(DARK_MODE_KEY)
      .then((val) => {
        if (val === 'true') setIsDark(true);
      })
      .catch(() => {});
  }, []);

  const setDarkMode = async (enabled) => {
    setIsDark(Boolean(enabled));
    try {
      await AsyncStorage.setItem(DARK_MODE_KEY, String(Boolean(enabled)));
    } catch {
      // Ignore storage error
    }
  };

  return (
    <ThemeContext.Provider
      value={{
        colors: isDark ? DARK_COLORS : LIGHT_COLORS,
        isDark,
        setDarkMode,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
