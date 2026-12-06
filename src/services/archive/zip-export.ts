import JSZip from 'jszip';
import type { ProjectWorkspace } from '@/types';
import { orderedProjectFiles } from '@/services/project/virtual-filesystem';

export function buildExportFiles(workspace: ProjectWorkspace): Record<string, string> {
  const files: Record<string, string> = {};
  for (const file of orderedProjectFiles(workspace)) {
    files[file.path] = file.content;
  }
  return files;
}

export function createArchiveName(now = new Date()): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `code-compiler-project-${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(
    now.getDate(),
  )}-${pad(now.getHours())}${pad(now.getMinutes())}.zip`;
}

export async function createProjectZip(workspace: ProjectWorkspace): Promise<Blob> {
  const zip = new JSZip();
  const files = buildExportFiles(workspace);
  for (const [path, content] of Object.entries(files)) {
    zip.file(path, content);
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

export async function exportProjectZip(workspace: ProjectWorkspace): Promise<string> {
  const blob = await createProjectZip(workspace);
  const filename = createArchiveName();
  downloadBlob(blob, filename);
  return filename;
}
