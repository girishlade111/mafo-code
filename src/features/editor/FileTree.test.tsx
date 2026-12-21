// @vitest-environment jsdom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ProjectFile } from '@/types';
import { FileTree, buildFileTree } from './FileTree';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function makeFile(id: string, path: string): ProjectFile {
  return {
    id,
    name: path.split('/').pop() ?? path,
    path,
    language: path.endsWith('.css') ? 'css' : 'html',
    content: '',
    revision: 1,
    createdAt: 1,
    updatedAt: 1,
  };
}

const FILES: ProjectFile[] = [
  makeFile('f1', 'index.html'),
  makeFile('f2', 'css/style.css'),
  makeFile('f3', 'css/theme/dark.css'),
  makeFile('f4', 'app.js'),
];

describe('buildFileTree', () => {
  it('nests files under their folders and keeps root files at the top level', () => {
    const tree = buildFileTree(FILES);
    const rootFiles = tree.filter((entry) => entry.kind === 'file').map((entry) => entry.file.path);
    expect(rootFiles).toEqual(['index.html', 'app.js']);

    const cssFolder = tree.find((entry) => entry.kind === 'folder' && entry.path === 'css');
    expect(cssFolder).toBeDefined();
    if (cssFolder && cssFolder.kind === 'folder') {
      const names = cssFolder.children.map((child) =>
        child.kind === 'folder' ? `dir:${child.path}` : child.file.path,
      );
      expect(names).toContain('css/style.css');
      expect(names).toContain('dir:css/theme');
    }
  });
});

describe('FileTree component', () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
  });

  it('renders folders and files, and selects a file on click', () => {
    const onSelect = vi.fn();
    act(() => {
      root.render(
        <FileTree
          files={FILES}
          activeFileId="f1"
          entryFileId="f1"
          filter=""
          onSelect={onSelect}
        />,
      );
    });

    expect(container.textContent).toContain('css');
    expect(container.textContent).toContain('style.css');

    const fileButton = Array.from(container.querySelectorAll('button')).find((button) =>
      button.textContent?.includes('app.js'),
    );
    expect(fileButton).toBeDefined();
    act(() => {
      fileButton?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });
    expect(onSelect).toHaveBeenCalledWith('f4');
  });

  it('collapses a folder when its header is clicked', () => {
    act(() => {
      root.render(
        <FileTree
          files={FILES}
          activeFileId="f1"
          entryFileId="f1"
          filter=""
          onSelect={() => {}}
        />,
      );
    });

    const folderButton = Array.from(container.querySelectorAll('button')).find((button) =>
      button.textContent?.includes('css'),
    );
    expect(folderButton?.getAttribute('aria-expanded')).toBe('true');
    act(() => {
      folderButton?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });
    expect(folderButton?.getAttribute('aria-expanded')).toBe('false');
    expect(container.textContent).not.toContain('style.css');
  });

  it('filters the tree by path', () => {
    act(() => {
      root.render(
        <FileTree
          files={FILES}
          activeFileId="f1"
          entryFileId="f1"
          filter="dark"
          onSelect={() => {}}
        />,
      );
    });
    expect(container.textContent).toContain('dark.css');
    expect(container.textContent).not.toContain('app.js');
  });
});
