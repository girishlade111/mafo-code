// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import JSZip from 'jszip';
import { parseSourceFiles } from './source-import';
import { parseProjectZip } from './zip-import';
import { createProjectZip } from './zip-export';
import { createProjectFile, repairWorkspace } from '@/services/project/virtual-filesystem';

const signal = new AbortController().signal;

function makeFile(path: string, content: string) {
  const bytes = new TextEncoder().encode(content);
  const entry = new File([content], path.split('/').pop() ?? path);
  Object.defineProperties(entry, {
    arrayBuffer: { value: async () => bytes.buffer },
    webkitRelativePath: { value: path },
  });
  return entry;
}

describe('source import', () => {
  it.each([
    ['HTML', 'html'],
    ['HTM', 'html'],
    ['CSS', 'css'],
    ['JS', 'javascript'],
    ['MJS', 'javascript'],
    ['JSON', 'json'],
    ['MD', 'markdown'],
    ['MARKDOWN', 'markdown'],
  ] as const)('classifies .%s case-insensitively', async (ext, expectedLang) => {
    const entry = makeFile(`sample.${ext}`, 'content');
    const result = await parseSourceFiles([entry], false, signal);
    expect(result.files).toHaveLength(1);
    expect(result.files[0]).toMatchObject({
      path: `sample.${ext}`,
      language: expectedLang,
      content: 'content',
    });
  });

  it('imports all supported files from a folder, strips outer folder prefix, and ignores assets', async () => {
    const result = await parseSourceFiles(
      [
        makeFile('site/index.html', '<link rel="stylesheet" href="css/main.css"><script src="js/app.js"></script>'),
        makeFile('site/pages/about.html', '<h1>About</h1>'),
        makeFile('site/css/main.css', 'h1 {}'),
        makeFile('site/css/responsive.css', '@media (max-width: 600px) {}'),
        makeFile('site/js/app.js', 'window.ready = true;'),
        makeFile('site/js/nav.mjs', 'export const nav = 1;'),
        makeFile('site/data/products.json', '{"items":[]}'),
        makeFile('site/README.md', '# Docs'),
        makeFile('site/assets/logo.png', ''),
        makeFile('site/node_modules/lib/index.js', ''),
      ],
      true,
      signal,
    );
    expect(result.files.map((item) => item.path)).toEqual([
      'index.html',
      'pages/about.html',
      'README.md',
      'css/main.css',
      'css/responsive.css',
      'data/products.json',
      'js/app.js',
      'js/nav.mjs',
    ]);
    expect(result.suggestedEntry).toBe('index.html');
    expect(result.ignoredCount).toBe(2);
  });

  it('rejects unsupported selections, oversized sources, and corrupt archives', async () => {
    await expect(parseSourceFiles([makeFile('site/logo.png', 'png')], true, signal)).rejects.toThrow(
      /no supported/i,
    );
    await expect(
      parseSourceFiles([makeFile('big.js', 'x'.repeat(2 * 1024 * 1024 + 1))], false, signal),
    ).rejects.toThrow(/2 MB/);
    await expect(parseProjectZip(makeFile('invalid.zip', 'not an archive'))).rejects.toThrow(
      /valid ZIP/i,
    );
  });

  it('exports and reimports a full multi-file project preserving paths, casing, and UTF-8', async () => {
    const files = [
      createProjectFile('index.html', '<h1>Résumé</h1><link rel="stylesheet" href="css/main.css"><script src="js/app.js"></script>'),
      createProjectFile('pages/about.html', '<h1>About</h1>'),
      createProjectFile('css/main.css', 'h1 {}'),
      createProjectFile('js/app.js', 'window.once = true;'),
      createProjectFile('data/products.json', '{"ok":true}'),
      createProjectFile('README.md', '# Project Notes'),
    ];
    const fileMap = Object.fromEntries(files.map((item) => [item.id, item]));
    const workspace = repairWorkspace({
      files: fileMap,
      fileOrder: files.map((item) => item.id),
      activeFileId: files[0].id,
      entryFileId: files[0].id,
    });

    const blob = await createProjectZip(workspace);
    const zip = await JSZip.loadAsync(blob);
    expect(Object.keys(zip.files).filter((name) => !zip.files[name].dir).sort()).toEqual([
      'README.md',
      'css/main.css',
      'data/products.json',
      'index.html',
      'js/app.js',
      'pages/about.html',
    ]);

    const imported = await parseProjectZip(new File([blob], 'project.zip'));
    expect(imported.files.map((item) => item.path).sort()).toEqual([
      'README.md',
      'css/main.css',
      'data/products.json',
      'index.html',
      'js/app.js',
      'pages/about.html',
    ]);
    expect(imported.files.find((item) => item.path === 'index.html')?.content).toContain('Résumé');
    expect(imported.files.find((item) => item.path === 'data/products.json')?.content).toBe('{"ok":true}');
  });
});
