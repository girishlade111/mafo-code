import type { SourceFiles } from '@/types';
import type { PreviewBundle } from '@/services/project/preview-adapter';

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

export interface BundleCssPatch {
  stylesheetPath: string;
  css: string;
  hasAssetTokens: boolean;
}

export function resolveBundleChange(
  previous: PreviewBundle | null,
  next: PreviewBundle,
  projectId: string,
  previousProjectId: string | null,
): { kind: PreviewChangeKind; cssPatches: BundleCssPatch[] } {
  if (!previous || previousProjectId !== projectId) {
    return { kind: 'document', cssPatches: [] };
  }
  if (
    previous.activeWebsitePageId !== next.activeWebsitePageId ||
    previous.sources.html !== next.sources.html ||
    previous.sources.js !== next.sources.js ||
    previous.dataSignature !== next.dataSignature ||
    previous.stylesheets.length !== next.stylesheets.length
  ) {
    return { kind: 'document', cssPatches: [] };
  }

  const patches: BundleCssPatch[] = [];
  for (let i = 0; i < next.stylesheets.length; i += 1) {
    const prevSheet = previous.stylesheets[i];
    const nextSheet = next.stylesheets[i];
    if (!prevSheet || prevSheet.path !== nextSheet.path) {
      return { kind: 'document', cssPatches: [] };
    }
    if (prevSheet.css !== nextSheet.css) {
      patches.push({
        stylesheetPath: nextSheet.path,
        css: nextSheet.css,
        hasAssetTokens: nextSheet.hasAssetTokens,
      });
    }
  }

  if (patches.length > 0) {
    return { kind: 'css', cssPatches: patches };
  }
  return { kind: 'none', cssPatches: [] };
}
