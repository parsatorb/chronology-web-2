import { useAppSelector } from './redux';

export function useThemeValue<T>(lightValue: T, darkValue: T): T {
  const theme = useAppSelector((state) => state.ui.theme);
  return theme === 'light' ? lightValue : darkValue;
}
