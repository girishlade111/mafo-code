import type { ProjectAssetMeta } from '@/types';
import { getAssetBlob } from '@/services/storage/asset-repository';

interface CachedMarkdownAssetUrl {
  projectId: string;
  assetId: string;
  path: string;
  revision: number;
  url: string;
}

/**
 * Project-scoped asset URL cache for Markdown preview rendering.
 * Preserves active Blob URLs across unchanged edits and revokes URLs cleanly on
 * file change, project switch, Markdown mode exit, or asset update.
 */
export class MarkdownAssetUrlCache {
  private entries = new Map<string, CachedMarkdownAssetUrl>();
  private activeProjectId: string | null = null;
  private createObjectUrl: (blob: Blob) => string;
  private revokeObjectUrl: (url: string) => void;
  private loadBlob: (assetId: string) => Promise<Blob | null>;

  constructor(deps?: {
    createObjectUrl?: (blob: Blob) => string;
    revokeObjectUrl?: (url: string) => void;
    loadBlob?: (assetId: string) => Promise<Blob | null>;
  }) {
    this.createObjectUrl = deps?.createObjectUrl ?? ((blob) => URL.createObjectURL(blob));
    this.revokeObjectUrl = deps?.revokeObjectUrl ?? ((url) => URL.revokeObjectURL(url));
    this.loadBlob = deps?.loadBlob ?? getAssetBlob;
  }

  private key(projectId: string, path: string): string {
    return `${projectId}:${path}`;
  }

  async resolveAssets(
    projectId: string,
    requestedPaths: string[],
    projectAssets: Record<string, ProjectAssetMeta>,
    signal?: AbortSignal,
  ): Promise<{ urls: Record<string, string>; missing: string[] }> {
    if (this.activeProjectId && this.activeProjectId !== projectId) {
      this.releaseAll();
    }
    this.activeProjectId = projectId;

    const needed = new Set(requestedPaths);
    for (const [k, entry] of this.entries) {
      if (entry.projectId !== projectId || !needed.has(entry.path)) {
        this.revokeObjectUrl(entry.url);
        this.entries.delete(k);
      }
    }

    const byPath = new Map<string, ProjectAssetMeta>();
    for (const asset of Object.values(projectAssets)) {
      if (asset.projectId === projectId) {
        byPath.set(asset.path, asset);
      }
    }

    const urls: Record<string, string> = {};
    const missing: string[] = [];

    for (const path of needed) {
      if (signal?.aborted) break;
      const meta = byPath.get(path);
      if (!meta) {
        missing.push(path);
        continue;
      }
      // Markdown images support SVG and raster image categories.
      if (meta.category !== 'svg' && meta.category !== 'image') {
        missing.push(path);
        continue;
      }

      const k = this.key(projectId, path);
      const cached = this.entries.get(k);
      if (cached && cached.assetId === meta.id && cached.revision === meta.revision) {
        urls[path] = cached.url;
        continue;
      }
      if (cached) {
        this.revokeObjectUrl(cached.url);
        this.entries.delete(k);
      }

      const blob = await this.loadBlob(meta.id);
      if (signal?.aborted) break;
      if (!blob) {
        missing.push(path);
        continue;
      }

      const url = this.createObjectUrl(blob);
      this.entries.set(k, {
        projectId,
        assetId: meta.id,
        path,
        revision: meta.revision,
        url,
      });
      urls[path] = url;
    }

    return { urls, missing };
  }

  getActiveUrlCount(): number {
    return this.entries.size;
  }

  releaseProject(projectId: string): void {
    for (const [k, entry] of this.entries) {
      if (entry.projectId === projectId) {
        this.revokeObjectUrl(entry.url);
        this.entries.delete(k);
      }
    }
    if (this.activeProjectId === projectId) {
      this.activeProjectId = null;
    }
  }

  releaseAll(): void {
    for (const entry of this.entries.values()) {
      this.revokeObjectUrl(entry.url);
    }
    this.entries.clear();
    this.activeProjectId = null;
  }
}
