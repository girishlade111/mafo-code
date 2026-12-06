import JSZip from 'jszip';
import type { ProjectAssetMeta, ProjectWorkspace } from '@/types';
import {
  isLegacyThreeFileWorkspace,
  LEGACY_FILE_IDS,
  orderedProjectFiles,
} from '@/services/project/virtual-filesystem';
import { buildExportHtml } from '@/services/runtime/document-builder';
import { getAssetBlob } from '@/services/storage/asset-repository';
import { readBlobArrayBuffer } from '@/utils/blob';

function hasLocalStyleLink(html: string): boolean {
  return /<link\b[^>]*rel\s*=\s*(?:"[^"]*\bstylesheet\b[^"]*"|'[^']*\bstylesheet\b[^']*')[^>]*>/i.test(
    html,
  );
}

function hasLocalScriptTag(html: string): boolean {
  return /<script\b[^>]*\bsrc\s*=/i.test(html);
}

export function buildExportFiles(workspace: ProjectWorkspace): Record<string, string> {
  const files: Record<string, string> = {};
  const legacyThreeFile = isLegacyThreeFileWorkspace(workspace);
  const legacyCss = workspace.files[LEGACY_FILE_IDS.css]?.content ?? '';
  const legacyJs = workspace.files[LEGACY_FILE_IDS.js]?.content ?? '';

  for (const file of orderedProjectFiles(workspace)) {
    if (
      legacyThreeFile &&
      file.id === LEGACY_FILE_IDS.html &&
      file.path === 'index.html' &&
      typeof DOMParser !== 'undefined' &&
      ((legacyCss.trim() && !hasLocalStyleLink(file.content)) ||
        (legacyJs.trim() && !hasLocalScriptTag(file.content)))
    ) {
      files[file.path] = buildExportHtml(file.content);
    } else {
      files[file.path] = file.content;
    }
  }
  return files;
}

export function createArchiveName(projectName?: string, now = new Date()): string {
  const sanitized = [...(projectName ?? '').trim()]
    .map((ch) => (ch.charCodeAt(0) <= 0x1f ? '-' : ch))
    .join('')
    .replace(/[<>:"/\\|?*]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  if (sanitized) {
    return `${sanitized}.zip`;
  }
  const pad = (value: number) => String(value).padStart(2, '0');
  return `code-compiler-project-${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(
    now.getDate(),
  )}-${pad(now.getHours())}${pad(now.getMinutes())}.zip`;
}

export async function createProjectZip(
  workspace: ProjectWorkspace,
  assets: ProjectAssetMeta[] = [],
  resolveBlob: (assetId: string) => Promise<Blob | null> = getAssetBlob,
): Promise<Blob> {
  const zip = new JSZip();
  const files = buildExportFiles(workspace);
  for (const [path, content] of Object.entries(files)) {
    zip.file(path, content);
  }
  for (const asset of assets) {
    const blob = await resolveBlob(asset.id);
    if (!blob) continue;
    const buffer = await readBlobArrayBuffer(blob);
    zip.file(asset.path, buffer, { binary: true });
  }
  return zip.generateAsync({
    type: 'blob',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  });
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = 'noopener';
  anchor.style.display = 'none';
  try {
    document.body.appendChild(anchor);
    anchor.click();
  } finally {
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}

export async function exportProjectZip(
  workspace: ProjectWorkspace,
  assets: ProjectAssetMeta[] = [],
  projectName?: string,
): Promise<string> {
  const blob = await createProjectZip(workspace, assets);
  const filename = createArchiveName(projectName);
  downloadBlob(blob, filename);
  return filename;
}
