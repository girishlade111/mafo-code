import type { ProjectAssetMeta } from '@/types';
import { getAssetBlob } from '@/services/storage/asset-repository';

export interface TrackedHostAssetUrl {
  projectId: string;
  assetId: string;
  path: string;
  revision: number;
  url: string;
}

/**
 * Tracks host-side preview/thumbnail Blob URLs and active runtime asset deliveries
 * so obsolete URLs are revoked cleanly and assets never leak across projects.
 */
class RuntimeAssetRegistry {
  private hostUrls = new Map<string, TrackedHostAssetUrl>();
  private runtimeDeliveries = new Map<
    string,
    { projectId: string; instanceId: string; paths: Map<string, number> }
  >();

  private hostKey(projectId: string, assetId: string): string {
    return `${projectId}:${assetId}`;
  }

  async acquireHostUrl(asset: ProjectAssetMeta): Promise<string | null> {
    const key = this.hostKey(asset.projectId, asset.id);
    const existing = this.hostUrls.get(key);
    if (existing && existing.revision === asset.revision) {
      return existing.url;
    }
    if (existing) {
      URL.revokeObjectURL(existing.url);
      this.hostUrls.delete(key);
    }

    const blob = await getAssetBlob(asset.id);
    if (!blob) return null;

    const url = URL.createObjectURL(blob);
    this.hostUrls.set(key, {
      projectId: asset.projectId,
      assetId: asset.id,
      path: asset.path,
      revision: asset.revision,
      url,
    });
    return url;
  }

  invalidateAsset(projectId: string, assetId: string): void {
    const key = this.hostKey(projectId, assetId);
    const existing = this.hostUrls.get(key);
    if (existing) {
      URL.revokeObjectURL(existing.url);
      this.hostUrls.delete(key);
    }
  }

  recordRuntimeDelivery(
    projectId: string,
    instanceId: string,
    asset: Pick<ProjectAssetMeta, 'path' | 'revision'>,
  ): void {
    let entry = this.runtimeDeliveries.get(instanceId);
    if (!entry || entry.projectId !== projectId) {
      entry = { projectId, instanceId, paths: new Map() };
      this.runtimeDeliveries.set(instanceId, entry);
    }
    entry.paths.set(asset.path, asset.revision);
  }

  releaseRuntimeInstance(instanceId: string): void {
    this.runtimeDeliveries.delete(instanceId);
  }

  cleanupProject(projectId: string): void {
    for (const [key, entry] of this.hostUrls) {
      if (entry.projectId === projectId) {
        URL.revokeObjectURL(entry.url);
        this.hostUrls.delete(key);
      }
    }
    for (const [instanceId, entry] of this.runtimeDeliveries) {
      if (entry.projectId === projectId) {
        this.runtimeDeliveries.delete(instanceId);
      }
    }
  }

  disposeAll(): void {
    for (const entry of this.hostUrls.values()) {
      URL.revokeObjectURL(entry.url);
    }
    this.hostUrls.clear();
    this.runtimeDeliveries.clear();
  }
}

export const runtimeAssetRegistry = new RuntimeAssetRegistry();
