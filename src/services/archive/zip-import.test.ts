// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import JSZip from 'jszip';
import {
  classifyExtension,
  isIgnoredArchivePath,
  isUnsafeArchivePath,
  parseProjectZip,
  ZipImportError,
} from './zip-import';

async function makeZipFile(files: Record<string, string>, name = 'project.zip'): Promise<File> {
  const zip = new JSZip();
  for (const [path, content] of Object.entries(files)) {
    zip.file(path, content);
  }
  const blob = await zip.generateAsync({ type: 'blob' });
  return new File([blob], name, { type: 'application/zip' });
}

describe('archive path helpers', () => {
  it('classifies all supported extensions case-insensitively', () => {
    expect(classifyExtension('index.html')).toBe('html');
    expect(classifyExtension('PAGE.HTM')).toBe('html');
    expect(classifyExtension('styles/main.css')).toBe('css');
    expect(classifyExtension('src/index.mjs')).toBe('javascript');
    expect(classifyExtension('data/config.JSON')).toBe('json');
    expect(classifyExtension('docs/README.md')).toBe('markdown');
    expect(classifyExtension('docs/notes.MARKDOWN')).toBe('markdown');
    expect(classifyExtension('app.js?cache=1')).toBeNull();
    expect(classifyExtension('image.png')).toBeNull();
  });

  it('flags traversal and absolute paths as unsafe', () => {
    expect(isUnsafeArchivePath('../secret.txt')).toBe(true);
    expect(isUnsafeArchivePath('a/../../b.txt')).toBe(true);
    expect(isUnsafeArchivePath('/etc/passwd')).toBe(true);
    expect(isUnsafeArchivePath('C:\\Windows\\win.ini')).toBe(true);
    expect(isUnsafeArchivePath('src/index.html')).toBe(false);
  });

  it('ignores platform noise', () => {
    expect(isIgnoredArchivePath('__MACOSX/._index.html')).toBe(true);
    expect(isIgnoredArchivePath('Thumbs.db')).toBe(true);
    expect(isIgnoredArchivePath('assets/')).toBe(true);
    expect(isIgnoredArchivePath('index.html')).toBe(false);
  });
});

describe('parseProjectZip', () => {
  it('retains all supported source files including multiple files per language, JSON, and Markdown', async () => {
    const file = await makeZipFile({
      'dist/other.html': '<h1>other</h1>',
      'dist/index.html': '<h1>main</h1>',
      'dist/css/main.css': 'body { color: red; }',
      'dist/css/theme.css': ':root {}',
      'dist/js/app.js': 'console.log(1);',
      'dist/js/helper.mjs': 'export const a = 1;',
      'dist/data/products.json': '{"products":[]}',
      'dist/README.md': '# Hello',
      'dist/logo.png': 'binary',
    });
    const result = await parseProjectZip(file);
    expect(result.files).toHaveLength(8);
    expect(result.suggestedEntry).toBe('dist/index.html');
    expect(result.ignoredCount).toBeGreaterThan(0);
  });

  it('rejects archives without any supported source files', async () => {
    const file = await makeZipFile({ 'image.png': 'png', 'archive.bin': 'bin' });
    await expect(parseProjectZip(file)).rejects.toBeInstanceOf(ZipImportError);
  });

  it('rejects oversized archives before parsing', async () => {
    const file = new File([new Uint8Array(16 * 1024 * 1024)], 'big.zip');
    await expect(parseProjectZip(file)).rejects.toThrow(/too large/i);
  });

  it('supports cancellation via AbortSignal', async () => {
    const file = await makeZipFile({ 'index.html': '<h1>hi</h1>' });
    const controller = new AbortController();
    controller.abort();
    await expect(parseProjectZip(file, controller.signal)).rejects.toThrow();
  });
});
