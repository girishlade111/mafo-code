import { describe, expect, it, vi } from 'vitest';
import type { ProjectAssetMeta } from '@/types';
import { MarkdownAssetUrlCache } from './markdown-assets';
import { useWorkspaceStore } from '@/stores/workspace-store';

describe('Conditional Markdown preview state transitions & asset isolation', () => {
  it('enforces website default and conditional Markdown mode transitions across files and projects', async () => {
    const store = useWorkspaceStore.getState();
    await store.resetWorkspace();

    const wsAfterReset = useWorkspaceStore.getState();
    expect(wsAfterReset.previewMode).toBe('website');

    // Cannot enter Markdown mode while non-Markdown file is active.
    const indexId = wsAfterReset.workspace.fileOrder[0];
    expect(useWorkspaceStore.getState().setPreviewMode('markdown')).toBe(false);
    expect(useWorkspaceStore.getState().previewMode).toBe('website');

    // Selecting Markdown keeps website mode default until explicitly activated.
    const readme = useWorkspaceStore.getState().createFile('README.md', '# Hello');
    const guide = useWorkspaceStore.getState().createFile('docs/guide.md', '# Guide');
    useWorkspaceStore.getState().selectFile(readme.id);
    expect(useWorkspaceStore.getState().previewMode).toBe('website');

    // Activating Markdown works when active file is Markdown.
    expect(useWorkspaceStore.getState().setPreviewMode('markdown')).toBe(true);
    expect(useWorkspaceStore.getState().previewMode).toBe('markdown');

    // Clicking a local Markdown link keeps Markdown mode on the linked doc.
    expect(useWorkspaceStore.getState().openMarkdownDocument(guide.id)).toBe(true);
    expect(useWorkspaceStore.getState().workspace.activeFileId).toBe(guide.id);
    expect(useWorkspaceStore.getState().previewMode).toBe('markdown');

    // Switching to another tab exits Markdown mode (website default).
    useWorkspaceStore.getState().selectFile(readme.id);
    expect(useWorkspaceStore.getState().previewMode).toBe('website');

    // Switching to CSS/HTML preserves/activates website mode; deleting active MD exits Markdown mode.
    useWorkspaceStore.getState().setPreviewMode('markdown');
    expect(useWorkspaceStore.getState().previewMode).toBe('markdown');
    useWorkspaceStore.getState().deleteFile(readme.id);
    expect(useWorkspaceStore.getState().previewMode).toBe('website');

    // Explicit return to website HTML page restores website mode.
    if (indexId && useWorkspaceStore.getState().workspace.files[indexId]) {
      useWorkspaceStore.getState().selectFile(guide.id);
      useWorkspaceStore.getState().setPreviewMode('markdown');
      expect(useWorkspaceStore.getState().openWebsiteFromMarkdown(indexId)).toBe(true);
      expect(useWorkspaceStore.getState().previewMode).toBe('website');
    }
  });

  it('supports Markdown-only projects with no HTML pages', () => {
    const store = useWorkspaceStore.getState();
    const res = store.replaceProject(
      [{ path: 'README.md', name: 'README.md', language: 'markdown', content: '# Standalone Docs' }],
      { conflict: 'overwrite' },
    );
    expect(res.added + res.updated).toBe(1);
    const state = useWorkspaceStore.getState();
    expect(state.workspace.activeWebsitePageId).toBeNull();
    expect(state.previewMode).toBe('website');
    expect(state.setPreviewMode('markdown')).toBe(true);
    expect(useWorkspaceStore.getState().previewMode).toBe('markdown');
  });

  it('isolates asset Blob URLs per project and revokes stale URLs cleanly', async () => {
    let nextId = 1;
    const revoked: string[] = [];
    const cache = new MarkdownAssetUrlCache({
      createObjectUrl: () => `blob:test/${nextId++}`,
      revokeObjectUrl: (url) => revoked.push(url),
      loadBlob: vi.fn(async () => new Blob(['png'], { type: 'image/png' })),
    });

    const projAAssets: Record<string, ProjectAssetMeta> = {
      a1: {
        id: 'a1',
        projectId: 'proj-A',
        name: 'logo.png',
        path: 'assets/logo.png',
        category: 'image',
        mimeType: 'image/png',
        byteSize: 3,
        revision: 1,
        createdAt: 1,
        updatedAt: 1,
      },
      foreign: {
        id: 'b1',
        projectId: 'proj-B',
        name: 'secret.png',
        path: 'assets/secret.png',
        category: 'image',
        mimeType: 'image/png',
        byteSize: 3,
        revision: 1,
        createdAt: 1,
        updatedAt: 1,
      },
    };

    const first = await cache.resolveAssets('proj-A', ['assets/logo.png', 'assets/secret.png'], projAAssets);
    expect(first.urls['assets/logo.png']).toBe('blob:test/1');
    expect(first.urls['assets/secret.png']).toBeUndefined();
    expect(first.missing).toEqual(['assets/secret.png']);

    // Unchanged revision reuses cached Blob URL without creating or revoking.
    const second = await cache.resolveAssets('proj-A', ['assets/logo.png'], projAAssets);
    expect(second.urls['assets/logo.png']).toBe('blob:test/1');
    expect(revoked).toHaveLength(0);

    // Switching projects revokes previous project URLs immediately.
    await cache.resolveAssets('proj-B', ['assets/secret.png'], projAAssets);
    expect(revoked).toContain('blob:test/1');
    cache.releaseAll();
    expect(cache.getActiveUrlCount()).toBe(0);
  });
});
