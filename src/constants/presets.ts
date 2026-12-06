import type { PreviewPreset } from '@/types';

export const PREVIEW_PRESETS: readonly PreviewPreset[] = [
  { id: 'desktop-1920', label: 'Desktop — 1920 × 1080', kind: 'desktop', width: 1920, height: 1080 },
  { id: 'desktop-1440', label: 'Desktop — 1440 × 900', kind: 'desktop', width: 1440, height: 900 },
  { id: 'desktop-1280', label: 'Desktop — 1280 × 720', kind: 'desktop', width: 1280, height: 720 },
  { id: 'tablet-1024', label: 'Tablet — 1024 × 768', kind: 'tablet', width: 1024, height: 768 },
  { id: 'tablet-768', label: 'Tablet — 768 × 1024', kind: 'tablet', width: 768, height: 1024 },
  { id: 'tablet-820', label: 'Tablet — 820 × 1180', kind: 'tablet', width: 820, height: 1180 },
  { id: 'mobile-360', label: 'Mobile — 360 × 800', kind: 'mobile', width: 360, height: 800 },
  { id: 'mobile-390', label: 'Mobile — 390 × 844', kind: 'mobile', width: 390, height: 844 },
  { id: 'mobile-412', label: 'Mobile — 412 × 915', kind: 'mobile', width: 412, height: 915 },
  { id: 'mobile-430', label: 'Mobile — 430 × 932', kind: 'mobile', width: 430, height: 932 },
];

export const DEFAULT_PREVIEW_PRESET = PREVIEW_PRESETS[2];

export const PREVIEW_SIZE_LIMITS = {
  minWidth: 240,
  maxWidth: 2560,
  minHeight: 240,
  maxHeight: 1600,
} as const;

export const PREVIEW_DEBOUNCE_LIMITS = {
  min: 150,
  max: 1500,
  step: 50,
} as const;

export const APP_VERSION = '1.0.0';
