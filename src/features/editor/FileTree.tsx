import { useMemo, useState } from 'react';
import { Check, ChevronDown, ChevronRight, Folder, FolderOpen, Star } from 'lucide-react';
import type { ProjectFile } from '@/types';
import { LANGUAGE_COLOR_VAR } from '@/services/project/project-types';
import { projectDirname } from '@/services/project/project-paths';

export interface FileTreeProps {
  files: ProjectFile[];
  activeFileId: string | null;
  entryFileId: string | null;
  filter: string;
  onSelect: (fileId: string) => void;
}

interface TreeFolder {
  kind: 'folder';
  path: string;
  name: string;
  depth: number;
  children: TreeEntry[];
}

interface TreeFile {
  kind: 'file';
  file: ProjectFile;
  depth: number;
}

type TreeEntry = TreeFolder | TreeFile;

function folderName(path: string): string {
  const parts = path.split('/');
  return parts[parts.length - 1] || path;
}

/**
 * Build a nested folder tree from flat project paths. Files keep their
 * workspace order inside each folder so the tree mirrors the file list.
 */
export function buildFileTree(files: ProjectFile[]): TreeEntry[] {
  const root: TreeEntry[] = [];
  const folders = new Map<string, TreeFolder>();

  const ensureFolder = (path: string, depth: number): TreeFolder => {
    const existing = folders.get(path);
    if (existing) return existing;
    const folder: TreeFolder = {
      kind: 'folder',
      path,
      name: folderName(path),
      depth,
      children: [],
    };
    folders.set(path, folder);
    const parentPath = projectDirname(path);
    if (parentPath) {
      const parent = ensureFolder(parentPath, depth - 1);
      parent.children.push(folder);
    } else {
      root.push(folder);
    }
    return folder;
  };

  for (const file of files) {
    const dir = projectDirname(file.path);
    const depth = dir ? dir.split('/').length : 0;
    if (dir) {
      const folder = ensureFolder(dir, depth - 1);
      folder.children.push({ kind: 'file', file, depth });
    } else {
      root.push({ kind: 'file', file, depth: 0 });
    }
  }

  return root;
}

function matchesFilter(entry: TreeEntry, needle: string): boolean {
  if (!needle) return true;
  if (entry.kind === 'file') return entry.file.path.toLowerCase().includes(needle);
  if (entry.path.toLowerCase().includes(needle)) return true;
  return entry.children.some((child) => matchesFilter(child, needle));
}

function TreeRows({
  entries,
  activeFileId,
  entryFileId,
  collapsed,
  onToggle,
  onSelect,
  needle,
  forceShow = false,
}: {
  entries: TreeEntry[];
  activeFileId: string | null;
  entryFileId: string | null;
  collapsed: Set<string>;
  onToggle: (path: string) => void;
  onSelect: (fileId: string) => void;
  needle: string;
  forceShow?: boolean;
}) {
  return (
    <>
      {entries.map((entry) => {
        if (!forceShow && !matchesFilter(entry, needle)) return null;
        if (entry.kind === 'folder') {
          const isCollapsed = collapsed.has(entry.path) && !needle;
          const folderMatches = Boolean(needle) && entry.path.toLowerCase().includes(needle);
          return (
            <div key={`dir:${entry.path}`} className="file-tree__group">
              <button
                type="button"
                className="file-tree__folder"
                style={{ paddingLeft: 8 + entry.depth * 12 }}
                aria-expanded={!isCollapsed}
                onClick={() => onToggle(entry.path)}
              >
                {isCollapsed ? (
                  <ChevronRight size={11} strokeWidth={2} aria-hidden="true" />
                ) : (
                  <ChevronDown size={11} strokeWidth={2} aria-hidden="true" />
                )}
                {isCollapsed ? (
                  <Folder size={12} strokeWidth={1.8} aria-hidden="true" />
                ) : (
                  <FolderOpen size={12} strokeWidth={1.8} aria-hidden="true" />
                )}
                <span className="file-tree__folder-name">{entry.name}</span>
              </button>
              {isCollapsed ? null : (
                <TreeRows
                  entries={entry.children}
                  activeFileId={activeFileId}
                  entryFileId={entryFileId}
                  collapsed={collapsed}
                  onToggle={onToggle}
                  onSelect={onSelect}
                  needle={needle}
                  forceShow={forceShow || folderMatches}
                />
              )}
            </div>
          );
        }
        const { file } = entry;
        return (
          <button
            key={file.id}
            type="button"
            role="menuitemradio"
            aria-checked={file.id === activeFileId}
            className={`menu__item file-tree__file${file.id === activeFileId ? ' is-active' : ''}`}
            style={{ paddingLeft: 8 + entry.depth * 12 + 14 }}
            title={file.path}
            onClick={() => onSelect(file.id)}
          >
            <span
              className="editor-file-menu__dot"
              style={{ background: LANGUAGE_COLOR_VAR[file.language] }}
              aria-hidden="true"
            />
            <span className="editor-file-menu__path">{file.name}</span>
            {file.id === entryFileId ? <Star size={11} aria-hidden="true" /> : null}
            {file.id === activeFileId ? <Check size={11} aria-hidden="true" /> : null}
          </button>
        );
      })}
    </>
  );
}

export function FileTree({
  files,
  activeFileId,
  entryFileId,
  filter,
  onSelect,
}: FileTreeProps) {
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const tree = useMemo(() => buildFileTree(files), [files]);
  const needle = filter.trim().toLowerCase();

  const toggle = (path: string) => {
    setCollapsed((current) => {
      const next = new Set(current);
      if (next.has(path)) next.delete(path);
      else next.add(path);
      return next;
    });
  };

  if (files.length === 0) {
    return <div className="editor-file-menu__empty">No files yet</div>;
  }

  return (
    <div className="file-tree" role="menu" aria-label="Project file tree">
      <TreeRows
        entries={tree}
        activeFileId={activeFileId}
        entryFileId={entryFileId}
        collapsed={collapsed}
        onToggle={toggle}
        onSelect={onSelect}
        needle={needle}
      />
    </div>
  );
}
