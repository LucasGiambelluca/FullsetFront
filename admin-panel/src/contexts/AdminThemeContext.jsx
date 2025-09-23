import { createContext, useContext } from 'react';

export const AdminThemeContext = createContext({
  themeKey: 'light',
  setThemeKey: () => {},
  COLORS: {
    pageBg: '#eef2f9',
    cardBg: '#fff',
    cardText: '#111',
    cardBorder: '#e5e7eb',
  },
});

export const useAdminTheme = () => useContext(AdminThemeContext);
