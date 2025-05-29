import { useEffect } from 'react';
import { useAppSelector } from '@/hooks/redux';

export function ThemeHandler() {
  const theme = useAppSelector((state) => state.app.theme);

  useEffect(() => {
    document.documentElement.classList.remove('light', 'dark');
    document.documentElement.classList.add(theme);
  }, [theme]);

  return null; // This component doesn't render anything visible
}
