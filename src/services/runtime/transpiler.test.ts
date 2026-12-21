import { describe, expect, it } from 'vitest';
import { needsTranspile, transpileSource } from './transpiler';
import { resolveEsModuleGraph } from './js-resolver';
import { createProjectFile } from '@/services/project/virtual-filesystem';

describe('transpileSource', () => {
  it('passes plain JavaScript through untouched', () => {
    expect(needsTranspile('javascript')).toBe(false);
    const result = transpileSource('const a = 1;', 'javascript');
    expect(result.ok).toBe(true);
    expect(result.code).toBe('const a = 1;');
  });

  it('transpiles JSX to React.createElement', () => {
    expect(needsTranspile('jsx')).toBe(true);
    const result = transpileSource('const App = () => <div>Hi</div>;', 'jsx', 'app.jsx');
    expect(result.ok).toBe(true);
    expect(result.code).toContain('React.createElement');
    expect(result.code).not.toContain('<div>');
  });

  it('strips TypeScript types', () => {
    const result = transpileSource(
      'const add = (a: number, b: number): number => a + b;',
      'typescript',
      'math.ts',
    );
    expect(result.ok).toBe(true);
    expect(result.code).not.toContain(': number');
    expect(result.code).toContain('const add');
  });

  it('transpiles TSX with both transforms', () => {
    const result = transpileSource(
      'const App = (props: { name: string }) => <h1>{props.name}</h1>;',
      'tsx',
      'app.tsx',
    );
    expect(result.ok).toBe(true);
    expect(result.code).toContain('React.createElement');
    expect(result.code).not.toContain(': string');
  });

  it('reports a syntax error instead of throwing', () => {
    const result = transpileSource('const = ;', 'jsx', 'broken.jsx');
    expect(result.ok).toBe(false);
    expect(result.error).toBeTruthy();
  });
});

describe('module graph with script languages', () => {
  it('resolves extensionless imports and transpiles TS modules', () => {
    const helper = createProjectFile('utils/format.ts', 'export const fmt = (v: number): string => String(v);');
    const entry = createProjectFile(
      'app.ts',
      "import { fmt } from './utils/format';\nconsole.log(fmt(2));",
    );
    const byPath = new Map([
      [helper.path, helper],
      [entry.path, entry],
    ]);
    const graph = resolveEsModuleGraph(entry, byPath);
    expect(graph.missingModules).toEqual([]);
    expect(graph.modules.map((m) => m.path)).toContain('utils/format.ts');
    const entryUnit = graph.modules.find((m) => m.path === 'app.ts');
    expect(entryUnit?.code).not.toContain(': string');
    expect(entryUnit?.rewrites.length).toBe(1);
  });

  it('rewrites specifier offsets correctly after JSX transpilation', () => {
    const dep = createProjectFile('dep.js', 'export const x = 1;');
    const entry = createProjectFile(
      'app.jsx',
      "import { x } from './dep';\nconst App = () => <div>{x}</div>;",
    );
    const byPath = new Map([
      [dep.path, dep],
      [entry.path, entry],
    ]);
    const graph = resolveEsModuleGraph(entry, byPath);
    const unit = graph.modules.find((m) => m.path === 'app.jsx');
    expect(unit?.rewrites.length).toBe(1);
    const rewrite = unit!.rewrites[0];
    const slice = unit!.code.slice(rewrite.start, rewrite.end);
    expect(slice).toMatch(/^__CC_MODULE_SPECIFIER_\d+__$/);
  });
});
