import JSZip from 'jszip';
import type { SourceFiles } from '@/types';
import { buildExportHtml } from '@/services/runtime/document-builder';

export const EXPORT_FILES = ['index.html', 'style.css', 'script.js'] as const;

export function buildExportFiles(sources: SourceFiles): Record<(typeof EXPORT_FILES)[number], string> {
  return {
    'index.html': buildExportHtml(sources.html),
    'style.css': sources.css,
    'script.js': sources.js,
  };
}

export function createArchiveName(now = new Date()): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `code-compiler-project-${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(
    now.getDate(),
  )}-${pad(now.getHours())}${pad(now.getMinutes())}.zip`;
}

export async function createProjectZip(sources: SourceFiles): Promise<Blob> {
  const zip = new JSZip();
  const files = buildExportFiles(sources);
  for (const name of EXPORT_FILES) {
    zip.file(name, files[name]);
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

export async function exportProjectZip(sources: SourceFiles): Promise<string> {
  const blob = await createProjectZip(sources);
  const filename = createArchiveName();
  downloadBlob(blob, filename);
  return filename;
}
