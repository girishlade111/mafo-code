// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import JSZip from 'jszip';
import {
  buildImportedSources,
  classifyExtension,
  isIgnoredArchivePath,
  isUnsafeArchivePath,
  normalizeHtmlReferences,
  parseProjectZip,
  ZipImportError,
} from './zip-import';

async function makeFile(files: Record<string, string>, name = 'project.zip'): Promise<File> {
  const zip = new JSZip();
  for (const [path, content] of Object.entries(files)) {
    zip.file(path, content);
  }
  const blob = await zip.generateAsync({ type: 'blob' });
  return new File([blob], name, { type: 'application/zip' });
}

describe('archive path helpers', () => {
  it('classifies supported extensions', () => {
    expect(classifyExtension('index.html')).toBe('html');
    expect(classifyExtension('PAGE.HTM')).toBe('html');
    expect(classifyExtension('styles/main.css')).toBe('css');
    expect(classifyExtension('app.js?cache=1')).toBe('js');
    expect(classifyExtension('notes.md')).toBeNull();
  });

  it('flags traversal and absolute paths as unsafe', () => {
    expect(isUnsafeArchivePath('../secret.txt')).toBe(true);
    expect(isUnsafeArchivePath('a/../../b.txt')).toBe(true);
    expect(isUnsafeArchivePath('/etc/passwd')).toBe(true);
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
  it('finds and prioritises conventional filenames', async () => {
    const file = await makeFile({
      'dist/other.html': '<h1>other</h1>',
      'dist/index.html': '<h1>main</h1>',
      'dist/style.css': 'body { color: red; }',
      'dist/script.js': 'console.log(1);',
      'dist/logo.png': 'binary',
    });
    const result = await parseProjectZip(file);
    expect(result.suggested.html).toBe('dist/index.html');
    expect(result.suggested.css).toBe('dist/style.css');
    expect(result.suggested.js).toBe('dist/script.js');
    expect(result.ignoredCount).toBeGreaterThan(0);
  });

  it('rejects archives without supported files', async () => {
    const file = await makeFile({ 'readme.md': '# hi' });
    await expect(parseProjectZip(file)).rejects.toBeInstanceOf(ZipImportError);
  });

  it('rejects oversized archives before parsing', async () => {
    const file = new File([new Uint8Array(16 * 1024 * 1024)], 'big.zip');
    await expect(parseProjectZip(file)).rejects.toThrow(/too large/i);
  });
});

describe('buildImportedSources', () => {
  it('keeps, clears, and maps selected files', async () => {
    const file = await makeFile({
      'site/index.html': '<link rel="stylesheet" href="site/main.css"><script src="site/app.js"></script>',
      'site/main.css': 'body { margin: 0; }',
      'site/app.js': 'console.log(2);',
    });
    const result = await parseProjectZip(file);
    const applied = buildImportedSources(result, {
      html: 'site/index.html',
      css: 'site/main.css',
      js: 'site/app.js',
    });
    expect(applied.css).toBe('body { margin: 0; }');
    expect(applied.js).toBe('console.log(2);');
    expect(applied.html).toContain('href="style.css"');
    expect(applied.html).toContain('src="script.js"');
  });

  it('omits files set to keep and blanks files set to clear', async () => {
    const file = await makeFile({ 'index.html': '<h1>a</h1>' });
    const result = await parseProjectZip(file);
    const applied = buildImportedSources(result, { html: 'keep', css: 'clear', js: 'keep' });
    expect('html' in applied).toBe(false);
    expect(applied.css).toBe('');
  });
});

describe('normalizeHtmlReferences', () => {
  it('rewrites only local references', () => {
    const html =
      '<link href="styles/main.css"><script src="https://cdn.example.com/app.js"></script><script src="js/app.js"></script>';
    const normalized = normalizeHtmlReferences(html, 'styles/main.css', 'js/app.js');
    expect(normalized).toContain('href="style.css"');
    expect(normalized).toContain('src="https://cdn.example.com/app.js"');
    expect(normalized).toContain('src="script.js"');
  });
});
