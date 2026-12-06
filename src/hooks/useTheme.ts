import { useEffect } from 'react';
import { useSettingsStore } from '@/stores/settings-store';

export function useTheme(): void {
  const theme = useSettingsStore((state) => state.theme);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = theme;
    const meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) meta.setAttribute('content', theme === 'dark' ? 'dark light' : 'light dark');
  }, [theme]);
}
