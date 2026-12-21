import type {
  ProjectAssetMeta,
  ProjectFile,
  ProjectRecord,
  ProjectWorkspace,
  VirtualNavigationEntry,
} from '@/types';
import { CURRENT_SCHEMA_VERSION, estimateAssetsBytes, estimateWorkspaceSourceBytes } from '@/services/project/virtual-filesystem';
import { derivePreviewBundle, type PreviewBundle } from '@/services/project/preview-adapter';
import type { SourceFiles } from '@/types';

export interface WorkspaceSnapshot {
  workspace: ProjectWorkspace;
  assets: Record<string, ProjectAssetMeta>;
  previewBundle: PreviewBundle;
  sources: SourceFiles;
}

export interface NavState {
  navigationHistory: VirtualNavigationEntry[];
  navigationIndex: number;
  missingPageState: null;
  currentQuery: string;
  currentHash: string;
}

export function createStarterProjectRecord(
  workspace: ProjectWorkspace,
  name = 'Starter Project',
): ProjectRecord {
  const now = workspace.updatedAt || Date.now();
  return {
    id: workspace.id,
    name,
    createdAt: now,
    updatedAt: now,
    lastOpenedAt: now,
    fileCount: workspace.fileOrder.length,
    assetCount: 0,
    estimatedByteSize: estimateWorkspaceSourceBytes(workspace),
    schemaVersion: CURRENT_SCHEMA_VERSION,
  };
}

export function initialNavState(workspace: ProjectWorkspace): NavState {
  const page = workspace.activeWebsitePageId
    ? workspace.files[workspace.activeWebsitePageId]
    : null;
  if (!page) {
    return {
      navigationHistory: [],
      navigationIndex: -1,
      missingPageState: null,
      currentQuery: '',
      currentHash: '',
    };
  }
  return {
    navigationHistory: [{ fileId: page.id, path: page.path, query: '', hash: '' }],
    navigationIndex: 0,
    missingPageState: null,
    currentQuery: '',
    currentHash: '',
  };
}

export function present(
  workspace: ProjectWorkspace,
  assets: Record<string, ProjectAssetMeta>,
): WorkspaceSnapshot {
  const previewBundle = derivePreviewBundle(workspace, assets);
  return {
    workspace,
    assets,
    previewBundle,
    sources: previewBundle.sources,
  };
}

export function syncActiveProjectMeta(
  project: ProjectRecord | null,
  workspace: ProjectWorkspace,
  assets: Record<string, ProjectAssetMeta>,
): ProjectRecord | null {
  if (!project) return null;
  return {
    ...project,
    fileCount: workspace.fileOrder.length,
    assetCount: Object.keys(assets).length,
    estimatedByteSize:
      estimateWorkspaceSourceBytes(workspace) + estimateAssetsBytes(Object.values(assets)),
    updatedAt: workspace.updatedAt,
  };
}

export function withContent(
  workspace: ProjectWorkspace,
  fileId: string,
  content: string,
): ProjectWorkspace {
  const file = workspace.files[fileId];
  if (!file || file.content === content) return workspace;
  const now = Date.now();
  return {
    ...workspace,
    updatedAt: now,
    files: {
      ...workspace.files,
      [fileId]: {
        ...file,
        content,
        revision: (file.revision || 1) + 1,
        updatedAt: now,
      },
    },
  };
}

export function assetsToMap(list: ProjectAssetMeta[]): Record<string, ProjectAssetMeta> {
  const map: Record<string, ProjectAssetMeta> = {};
  for (const item of list) map[item.id] = item;
  return map;
}

export function orderedFilesOf(workspace: ProjectWorkspace): ProjectFile[] {
  return workspace.fileOrder
    .map((id) => workspace.files[id])
    .filter((file): file is ProjectFile => Boolean(file));
}
