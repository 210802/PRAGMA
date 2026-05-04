import { createContext } from 'react';

export const ThemeCtx = createContext({
  accent: '#1D9E75',
  density: 'comfortable',
  font: 'inter',
  appDark: true,
});
