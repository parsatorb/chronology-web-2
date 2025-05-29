import { useAppSelector } from './redux';

export function useThemeValue<T>(lightValue: T, darkValue: T): T {
  const theme = useAppSelector((state) => state.app.theme);
  return theme === 'light' ? lightValue : darkValue;
}
