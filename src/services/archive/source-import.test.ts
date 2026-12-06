// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import JSZip from 'jszip';
import { buildImportedSources, parseSourceFiles } from './source-import';
import { parseProjectZip } from './zip-import';
import { createProjectZip } from './zip-export';

const signal = new AbortController().signal;
function file(path: string, content: string) {
  const bytes = new TextEncoder().encode(content);
  const entry = new File([content], path.split('/').pop() ?? path);
  Object.defineProperties(entry, {
    arrayBuffer: { value: async () => bytes.buffer },
    webkitRelativePath: { value: path },
  });
  return entry;
}

describe('source import', () => {
  it.each([['HTML', 'html'], ['CSS', 'css'], ['JS', 'js']] as const)(
    'maps a single %s source without changing the other two', async (ext, id) => {
      const entry = file('entry.' + ext, 'hello');
      const result = await parseSourceFiles([entry], false, signal);
      const mapping = { html: 'keep', css: 'keep', js: 'keep', [id]: entry.name };
      expect(buildImportedSources(result, mapping)).toEqual({ [id]: 'hello' });
    },
  );

  it('ranks nested references over unrelated conventional filenames and ignores assets', async () => {
    const result = await parseSourceFiles([
      file('site/pages/index.html', '<link rel="stylesheet" href="../css/main.css?v=1"><script src="../js/app.js"></script>'),
      file('site/style.css', 'body {}'), file('site/css/main.css', 'h1 {}'),
      file('site/js/app.js', 'window.ready = true;'), file('site/assets/logo.png', ''),
      file('site/node_modules/lib/index.js', ''),
    ], true, signal);
    expect(result.suggested).toEqual({ html: 'site/pages/index.html', css: 'site/css/main.css', js: 'site/js/app.js' });
    expect(result.ignoredCount).toBe(2);
    expect(buildImportedSources(result, { html: result.suggested.html!, css: result.suggested.css!, js: result.suggested.js! }))
      .toMatchObject({ html: '<link rel="stylesheet" href="style.css?v=1"><script src="script.js"></script>', css: 'h1 {}' });
  });

  it('rejects unsupported selections, oversized sources, and corrupt archives', async () => {
    await expect(parseSourceFiles([file('site/README.md', 'readme')], true, signal)).rejects.toThrow(/no supported/i);
    await expect(parseSourceFiles([file('big.js', 'x'.repeat(2 * 1024 * 1024 + 1))], false, signal)).rejects.toThrow(/2 MB/);
    await expect(parseProjectZip(file('invalid.zip', 'not an archive'))).rejects.toThrow(/valid ZIP/i);
  });

  it('exports and reimports three root files without inserting another canonical reference', async () => {
    const html = '<h1>Résumé</h1><link rel="stylesheet" href="style.css?v=1"><script>window.inline = true</script><script src="script.js#start"></script>';
    const blob = await createProjectZip({ html, css: 'h1 {}', js: 'window.once = true;' });
    const zip = await JSZip.loadAsync(blob);
    expect(Object.keys(zip.files).sort()).toEqual(['index.html', 'script.js', 'style.css']);
    const output = await zip.file('index.html')!.async('string');
    expect(output.match(/src="script\.js/g)).toHaveLength(1);
    expect(output.match(/href="style\.css/g)).toHaveLength(1);
    expect(output).toContain('Résumé');
    expect(output).toContain('window.inline');
    const imported = await parseProjectZip(new File([blob], 'project.zip'));
    expect(imported.suggested).toEqual({ html: 'index.html', css: 'style.css', js: 'script.js' });
    expect(imported.candidates.js[0]?.content).toBe('window.once = true;');
  });
});
