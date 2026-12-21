import { describe, expect, it } from 'vitest';
import { buildSearchMatcher, searchWorkspace } from './search-service';
import { createDefaultWorkspace } from '@/services/project/virtual-filesystem';
import type { ProjectWorkspace } from '@/types';

function makeWorkspace(): ProjectWorkspace {
  const ws = createDefaultWorkspace(1000, 'test-ws');
  ws.files['file-a'] = {
    id: 'file-a',
    name: 'app.js',
    path: 'js/app.js',
    language: 'javascript',
    content: 'const total = 1;\nconsole.log(total);\n',
    revision: 1,
    createdAt: 1000,
    updatedAt: 1000,
  };
  ws.fileOrder.push('file-a');
  return ws;
}

describe('searchWorkspace', () => {
  it('finds matches across files with line and column', () => {
    const ws = makeWorkspace();
    const result = searchWorkspace(ws, { query: 'total' });
    expect(result.totalMatches).toBe(2);
    expect(result.files.map((f) => f.path)).toContain('js/app.js');
    const first = result.matches[0];
    expect(first.line).toBe(1);
    expect(first.column).toBe(7);
  });

  it('supports case sensitivity and whole word', () => {
    const ws = makeWorkspace();
    expect(searchWorkspace(ws, { query: 'TOTAL', caseSensitive: true }).totalMatches).toBe(0);
    expect(searchWorkspace(ws, { query: 'TOTAL', caseSensitive: false }).totalMatches).toBe(2);
    expect(searchWorkspace(ws, { query: 'tot', wholeWord: true }).totalMatches).toBe(0);
    expect(searchWorkspace(ws, { query: 'total', wholeWord: true }).totalMatches).toBe(2);
  });

  it('supports regular expressions and reports invalid patterns', () => {
    const ws = makeWorkspace();
    // The starter workspace also contains console.log calls, so scope to js/app.js.
    const regexHits = searchWorkspace(ws, {
      query: 'console\\.log\\(total\\)',
      useRegex: true,
      fileFilter: 'js/app.js',
    });
    expect(regexHits.totalMatches).toBe(1);
    const bad = searchWorkspace(ws, { query: '([', useRegex: true });
    expect(bad.error).toBeTruthy();
    expect(bad.totalMatches).toBe(0);
  });

  it('filters by file path and truncates at maxResults', () => {
    const ws = makeWorkspace();
    expect(searchWorkspace(ws, { query: 'total', fileFilter: 'js/' }).totalMatches).toBe(2);
    expect(searchWorkspace(ws, { query: 'total', fileFilter: 'css/' }).totalMatches).toBe(0);
    const limited = searchWorkspace(ws, { query: 'total', maxResults: 1 });
    expect(limited.totalMatches).toBe(1);
    expect(limited.truncated).toBe(true);
  });

  it('returns nothing for an empty query', () => {
    const ws = makeWorkspace();
    expect(searchWorkspace(ws, { query: '' }).totalMatches).toBe(0);
    expect(buildSearchMatcher({ query: '' }).regex).toBeNull();
  });
});
