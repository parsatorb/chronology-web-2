import { useEffect } from 'react';
import { useAppSelector } from '@/hooks/redux';

export function ThemeHandler() {
  const theme = useAppSelector((state) => state.app.theme);

  useEffect(() => {
      // Also update the class on the html element for tailwind
      document.documentElement.classList.remove('light', 'dark', 'black', 'white');
      document.documentElement.classList.add(theme);
  }, [theme]);

  return null; // This component doesn't render anything visible
}
