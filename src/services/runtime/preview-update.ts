import type { SourceFiles } from '@/types';

export type PreviewChangeKind = 'none' | 'css' | 'document';

export function resolvePreviewChange(previous: SourceFiles, next: SourceFiles): PreviewChangeKind {
  if (previous.html !== next.html || previous.js !== next.js) return 'document';
  if (previous.css !== next.css) return 'css';
  return 'none';
}

export function looksLikeCssOnly(previous: SourceFiles | null, next: SourceFiles): boolean {
  if (!previous) return false;
  return resolvePreviewChange(previous, next) === 'css';
}
