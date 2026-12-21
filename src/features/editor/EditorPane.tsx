import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Braces,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardCopy,
  Copy,
  FileCode2,
  FileJson,
  FilePlus2,
  FileText,
  Hash,
  MoreHorizontal,
  Pencil,
  Plus,
  Star,
  Trash2,
} from 'lucide-react';
import type { ProjectFile, ProjectLanguage } from '@/types';
import {
  projectBasename,
  projectDirname,
  ProjectPathError,
} from '@/services/project/project-paths';
import { LANGUAGE_COLOR_VAR, LANGUAGE_LABEL } from '@/services/project/project-types';
import { orderedProjectFiles, uniqueProjectPath } from '@/services/project/virtual-filesystem';
import { useDiagnosticsStore } from '@/stores/diagnostics-store';
import { useEditorStore } from '@/stores/editor-store';
import { useSettingsStore } from '@/stores/settings-store';
import { useWorkspaceStore } from '@/stores/workspace-store';
import { notify } from '@/stores/notification-store';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { Dialog } from '@/components/Dialog';
import { CodeMirrorEditor } from './CodeMirrorEditor';

// Monaco is heavy (~3.8 MB); load it only when the desktop editor actually mounts.
const MonacoEditor = lazy(() =>
  import('./MonacoEditor').then((module) => ({ default: module.MonacoEditor })),
);

const LANGUAGE_ICONS: Record<ProjectLanguage, typeof FileCode2> = {
  html: FileCode2,
  css: Hash,
  javascript: Braces,
  jsx: Braces,
  typescript: Braces,
  tsx: Braces,
  json: FileJson,
  markdown: FileText,
};

type PathDialog = { mode: 'create' | 'rename' | 'duplicate'; fileId: string; value: string };
type ContextMenuState = { fileId: string; x: number; y: number };

function buildTabLabels(files: ProjectFile[]): Map<string, { label: string; disambiguator: string | null }> {
  const counts = new Map<string, number>();
  for (const file of files) {
    const base = projectBasename(file.path).toLowerCase();
    counts.set(base, (counts.get(base) ?? 0) + 1);
  }
  const labels = new Map<string, { label: string; disambiguator: string | null }>();
  for (const file of files) {
    const base = projectBasename(file.path);
    const hasDuplicates = (counts.get(base.toLowerCase()) ?? 0) > 1;
    const dir = projectDirname(file.path);
    labels.set(file.id, {
      label: base,
      disambiguator: hasDuplicates ? (dir || 'root') : null,
    });
  }
  return labels;
}

export function EditorPane({
  onNewProject,
  onOpenImport,
}: {
  onNewProject?: () => void;
  onOpenImport?: () => void;
} = {}) {
  const activeProject = useWorkspaceStore((state) => state.activeProject);
  const workspace = useWorkspaceStore((state) => state.workspace);
  const setFileContent = useWorkspaceStore((state) => state.setFileContent);
  const createFile = useWorkspaceStore((state) => state.createFile);
  const renameFile = useWorkspaceStore((state) => state.renameFile);
  const duplicateFile = useWorkspaceStore((state) => state.duplicateFile);
  const deleteFile = useWorkspaceStore((state) => state.deleteFile);
  const moveFile = useWorkspaceStore((state) => state.moveFile);
  const selectWorkspaceFile = useWorkspaceStore((state) => state.selectFile);
  const setEntryFile = useWorkspaceStore((state) => state.setEntryFile);

  const update = useSettingsStore((state) => state.update);
  const theme = useSettingsStore((state) => state.theme);
  const fontSize = useSettingsStore((state) => state.fontSize);
  const fontFamily = useSettingsStore((state) => state.fontFamily);
  const tabSize = useSettingsStore((state) => state.tabSize);
  const wordWrap = useSettingsStore((state) => state.wordWrap);
  const lineNumbers = useSettingsStore((state) => state.lineNumbers);
  const minimap = useSettingsStore((state) => state.minimap);
  const autoCloseBrackets = useSettingsStore((state) => state.autoCloseBrackets);
  const autoIndent = useSettingsStore((state) => state.autoIndent);

  const navigation = useEditorStore((state) => state.navigation);
  const setPosition = useEditorStore((state) => state.setPosition);
  const setMobileCursor = useEditorStore((state) => state.setMobileCursor);
  const setStaticProblems = useDiagnosticsStore((state) => state.setStaticProblems);
  const isMobileEditor = useMediaQuery('(max-width: 900px)');

  const files = useMemo(() => orderedProjectFiles(workspace), [workspace]);
  const tabLabels = useMemo(() => buildTabLabels(files), [files]);
  const activeFile =
    (workspace.activeFileId ? workspace.files[workspace.activeFileId] : undefined) ?? files[0] ?? null;
  const activeFileId = activeFile?.id ?? '';

  const [pathDialog, setPathDialog] = useState<PathDialog | null>(null);
  const [dialogError, setDialogError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ProjectFile | null>(null);
  const [actionsOpen, setActionsOpen] = useState(false);
  const [listOpen, setListOpen] = useState(false);
  const [fileFilter, setFileFilter] = useState('');
  const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null);
  const [scrollState, setScrollState] = useState({ left: false, right: false });
  const [dragFileId, setDragFileId] = useState<string | null>(null);
  const [dropTargetId, setDropTargetId] = useState<string | null>(null);

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const actionsRef = useRef<HTMLDivElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);
  const contextRef = useRef<HTMLDivElement | null>(null);

  const updateScrollButtons = useCallback(() => {
    const scroller = scrollRef.current;
    if (!scroller) {
      setScrollState({ left: false, right: false });
      return;
    }
    const maxScroll = scroller.scrollWidth - scroller.clientWidth;
    setScrollState({
      left: scroller.scrollLeft > 2,
      right: maxScroll - scroller.scrollLeft > 2,
    });
  }, []);

  const selectFile = useCallback(
    (fileId: string) => {
      if (!workspace.files[fileId]) return;
      selectWorkspaceFile(fileId);
      update({ activeFile: fileId });
      setListOpen(false);
      setActionsOpen(false);
      setContextMenu(null);
    },
    [workspace.files, selectWorkspaceFile, update],
  );

  useEffect(() => {
    const scroller = scrollRef.current;
    if (!scroller) return undefined;
    const onWheel = (event: WheelEvent) => {
      if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
      if (scroller.scrollWidth <= scroller.clientWidth) return;
      event.preventDefault();
      scroller.scrollLeft += event.deltaY;
    };
    const onScroll = () => updateScrollButtons();
    scroller.addEventListener('wheel', onWheel, { passive: false });
    scroller.addEventListener('scroll', onScroll, { passive: true });
    const observer =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(updateScrollButtons) : null;
    observer?.observe(scroller);
    updateScrollButtons();
    return () => {
      scroller.removeEventListener('wheel', onWheel);
      scroller.removeEventListener('scroll', onScroll);
      observer?.disconnect();
    };
  }, [updateScrollButtons, files.length]);

  useEffect(() => {
    const activeTab = scrollRef.current?.querySelector<HTMLElement>('[aria-selected="true"]');
    activeTab?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    updateScrollButtons();
  }, [activeFileId, files.length, updateScrollButtons]);

  useEffect(() => {
    if (!actionsOpen && !listOpen && !contextMenu) return undefined;
    const onPointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (actionsOpen && !actionsRef.current?.contains(target)) setActionsOpen(false);
      if (listOpen && !listRef.current?.contains(target)) setListOpen(false);
      if (contextMenu && !contextRef.current?.contains(target)) setContextMenu(null);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setActionsOpen(false);
      setListOpen(false);
      setContextMenu(null);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [actionsOpen, listOpen, contextMenu]);

  useEffect(() => {
    if (!listOpen) setFileFilter('');
  }, [listOpen]);

  const openPathDialog = (mode: 'create' | 'rename' | 'duplicate', target?: ProjectFile | null) => {
    const subject = target ?? activeFile;
    setDialogError(null);
    setActionsOpen(false);
    setContextMenu(null);
    if (mode === 'create') {
      const defaultPath = uniqueProjectPath(workspace, 'new-file.html');
      setPathDialog({ mode, fileId: '', value: defaultPath });
    } else if (subject && mode === 'rename') {
      setPathDialog({ mode, fileId: subject.id, value: subject.path });
    } else if (subject && mode === 'duplicate') {
      setPathDialog({
        mode,
        fileId: subject.id,
        value: uniqueProjectPath(workspace, subject.path),
      });
    }
  };

  const copyRelativePath = async (file: ProjectFile) => {
    setActionsOpen(false);
    setContextMenu(null);
    try {
      await navigator.clipboard.writeText(file.path);
      notify('info', `Copied path: ${file.path}`);
    } catch {
      notify('warning', `Relative path: ${file.path}`);
    }
  };

  const submitPath = () => {
    if (!pathDialog) return;
    try {
      if (pathDialog.mode === 'create') {
        const created = createFile(pathDialog.value);
        update({ activeFile: created.id });
      } else if (pathDialog.mode === 'rename') {
        renameFile(pathDialog.fileId, pathDialog.value);
      } else {
        const copy = duplicateFile(pathDialog.fileId, pathDialog.value);
        if (copy) update({ activeFile: copy.id });
      }
      setPathDialog(null);
      setDialogError(null);
    } catch (error) {
      setDialogError(
        error instanceof ProjectPathError || error instanceof Error
          ? error.message
          : 'The file path could not be saved.',
      );
    }
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    const removedPath = deleteTarget.path;
    deleteFile(deleteTarget.id);
    const next = useWorkspaceStore.getState().workspace;
    update({ activeFile: next.activeFileId ?? '' });
    setDeleteTarget(null);
    setActionsOpen(false);
    setContextMenu(null);
    notify('info', `Deleted ${removedPath}.`, {
      label: 'Undo',
      run: () => {
        const ok = useWorkspaceStore.getState().undoDeleteFile();
        if (ok) {
          const restored = useWorkspaceStore.getState().workspace;
          update({ activeFile: restored.activeFileId ?? '' });
          notify('success', `Restored ${removedPath}.`);
        } else {
          notify('warning', 'Nothing to restore.');
        }
      },
    });
  };

  const scrollTabsBy = (delta: number) => {
    scrollRef.current?.scrollBy({ left: delta, behavior: 'smooth' });
  };

  const filteredListFiles = useMemo(() => {
    const query = fileFilter.trim().toLowerCase();
    if (!query) return files;
    return files.filter((file) => file.path.toLowerCase().includes(query));
  }, [files, fileFilter]);

  const contextFile = contextMenu ? workspace.files[contextMenu.fileId] ?? null : null;

  return (
    <section
      className="editor-pane"
      aria-label="Source editor"
      onKeyDown={(event) => {
        if (!(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey) return;
        if (!/^[1-9]$/.test(event.key)) return;
        const target = files[Number(event.key) - 1];
        if (!target) return;
        event.preventDefault();
        selectFile(target.id);
      }}
    >
      <div className="editor-tabbar">
        {scrollState.left ? (
          <button
            type="button"
            className="editor-tabbar__scroll"
            aria-label="Scroll tabs left"
            onClick={() => scrollTabsBy(-160)}
          >
            <ChevronLeft size={13} strokeWidth={1.9} />
          </button>
        ) : null}

        <div className="editor-tabs" role="tablist" aria-label="Project files" ref={scrollRef}>
          {files.map((file, index) => {
            const Icon = LANGUAGE_ICONS[file.language];
            const selected = file.id === activeFileId;
            const isEntry = file.id === workspace.entryFileId;
            const labelInfo = tabLabels.get(file.id);
            return (
              <button
                key={file.id}
                type="button"
                role="tab"
                aria-selected={selected}
                className="editor-tab"
                style={{ ['--tab-accent' as string]: LANGUAGE_COLOR_VAR[file.language] }}
                onClick={() => selectFile(file.id)}
                onDoubleClick={() => openPathDialog('rename', file)}
                draggable
                onDragStart={(event) => {
                  setDragFileId(file.id);
                  event.dataTransfer.effectAllowed = 'move';
                  event.dataTransfer.setData('text/plain', file.id);
                }}
                onDragEnd={() => {
                  setDragFileId(null);
                  setDropTargetId(null);
                }}
                onDragOver={(event) => {
                  if (!dragFileId || dragFileId === file.id) return;
                  event.preventDefault();
                  event.dataTransfer.dropEffect = 'move';
                  if (dropTargetId !== file.id) setDropTargetId(file.id);
                }}
                onDrop={(event) => {
                  event.preventDefault();
                  const sourceId = dragFileId ?? event.dataTransfer.getData('text/plain');
                  const targetIndex = files.findIndex((item) => item.id === file.id);
                  if (sourceId && targetIndex >= 0) {
                    moveFile(sourceId, targetIndex);
                  }
                  setDragFileId(null);
                  setDropTargetId(null);
                }}
                data-drop-target={dropTargetId === file.id ? 'true' : undefined}
                onContextMenu={(event) => {
                  event.preventDefault();
                  const x = Math.min(event.clientX, window.innerWidth - 208);
                  const y = Math.min(event.clientY, window.innerHeight - 190);
                  setActionsOpen(false);
                  setListOpen(false);
                  setContextMenu({ fileId: file.id, x: Math.max(8, x), y: Math.max(8, y) });
                }}
                title={`${file.path} · ${LANGUAGE_LABEL[file.language]}${
                  isEntry ? ' · Entry page' : ''
                }${index < 9 ? ` · Ctrl+${index + 1}` : ''}`}
              >
                <span className="editor-tab__icon">
                  <Icon size={13} strokeWidth={1.8} aria-hidden="true" />
                </span>
                <span className="editor-tab__name">{labelInfo?.label ?? file.name}</span>
                {labelInfo?.disambiguator ? (
                  <span className="editor-tab__dir">{labelInfo.disambiguator}</span>
                ) : null}
                {isEntry ? (
                  <span className="editor-tab__entry" title="Preview entry page">
                    entry
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>

        {scrollState.right ? (
          <button
            type="button"
            className="editor-tabbar__scroll"
            aria-label="Scroll tabs right"
            onClick={() => scrollTabsBy(160)}
          >
            <ChevronRight size={13} strokeWidth={1.9} />
          </button>
        ) : null}

        <div className="editor-tabbar__tools">
          <button
            type="button"
            className="ui-button ui-button--icon"
            aria-label="Create file"
            data-tooltip="New file"
            onClick={() => openPathDialog('create')}
          >
            <Plus size={14} strokeWidth={1.9} />
          </button>
          <div className="menu-anchor" ref={listRef}>
            <button
              type="button"
              className="ui-button ui-button--icon"
              aria-label="List project files"
              aria-haspopup="menu"
              aria-expanded={listOpen}
              data-tooltip={`All files (${files.length})`}
              onClick={() => {
                setListOpen((open) => !open);
                setActionsOpen(false);
                setContextMenu(null);
              }}
            >
              <ChevronDown size={13} strokeWidth={1.9} />
            </button>
            {listOpen ? (
              <div className="menu editor-file-menu" role="menu" aria-label="Project files">
                {files.length > 4 ? (
                  <div className="editor-file-menu__search">
                    <input
                      type="text"
                      className="ui-input"
                      aria-label="Filter project files"
                      placeholder="Filter files..."
                      value={fileFilter}
                      autoFocus
                      onChange={(event) => setFileFilter(event.target.value)}
                    />
                  </div>
                ) : null}
                <div className="editor-file-menu__list">
                  {filteredListFiles.length === 0 ? (
                    <div className="editor-file-menu__empty">No matching files</div>
                  ) : (
                    filteredListFiles.map((file) => (
                      <button
                        key={file.id}
                        type="button"
                        role="menuitemradio"
                        aria-checked={file.id === activeFileId}
                        className="menu__item"
                        title={file.path}
                        onClick={() => selectFile(file.id)}
                      >
                        <span
                          className="editor-file-menu__dot"
                          style={{ background: LANGUAGE_COLOR_VAR[file.language] }}
                          aria-hidden="true"
                        />
                        <span className="editor-file-menu__path">{file.path}</span>
                        {file.id === workspace.entryFileId ? (
                          <Star size={11} aria-hidden="true" />
                        ) : null}
                        {file.id === activeFileId ? <Check size={11} aria-hidden="true" /> : null}
                      </button>
                    ))
                  )}
                </div>
              </div>
            ) : null}
          </div>
          <div className="menu-anchor" ref={actionsRef}>
            <button
              type="button"
              className="ui-button ui-button--icon"
              aria-label="File actions"
              aria-haspopup="menu"
              aria-expanded={actionsOpen}
              data-tooltip="File actions"
              onClick={() => {
                setActionsOpen((open) => !open);
                setListOpen(false);
                setContextMenu(null);
              }}
            >
              <MoreHorizontal size={14} strokeWidth={1.9} />
            </button>
            {actionsOpen ? (
              <div className="menu" role="menu" aria-label="File actions">
                <button
                  type="button"
                  role="menuitem"
                  className="menu__item"
                  disabled={!activeFile}
                  onClick={() => openPathDialog('rename', activeFile)}
                >
                  <Pencil size={13} aria-hidden="true" />
                  Rename…
                </button>
                <button
                  type="button"
                  role="menuitem"
                  className="menu__item"
                  disabled={!activeFile}
                  onClick={() => openPathDialog('duplicate', activeFile)}
                >
                  <Copy size={13} aria-hidden="true" />
                  Duplicate…
                </button>
                <button
                  type="button"
                  role="menuitem"
                  className="menu__item"
                  disabled={!activeFile}
                  onClick={() => activeFile && void copyRelativePath(activeFile)}
                >
                  <ClipboardCopy size={13} aria-hidden="true" />
                  Copy relative path
                </button>
                {activeFile?.language === 'html' ? (
                  <button
                    type="button"
                    role="menuitem"
                    className="menu__item"
                    disabled={activeFile.id === workspace.entryFileId}
                    onClick={() => {
                      setEntryFile(activeFile.id);
                      setActionsOpen(false);
                    }}
                  >
                    <Star size={13} aria-hidden="true" />
                    Set as entry page
                  </button>
                ) : null}
                <div className="menu__separator" role="separator" />
                <button
                  type="button"
                  role="menuitem"
                  className="menu__item"
                  disabled={!activeFile}
                  onClick={() => {
                    setDeleteTarget(activeFile);
                    setActionsOpen(false);
                  }}
                >
                  <Trash2 size={13} aria-hidden="true" />
                  Delete…
                </button>
              </div>
            ) : null}
          </div>
        </div>
      </div>

      {contextFile && contextMenu ? (
        <div
          ref={contextRef}
          className="menu editor-context-menu"
          role="menu"
          aria-label={`Actions for ${contextFile.path}`}
          style={{ left: contextMenu.x, top: contextMenu.y }}
        >
          <button
            type="button"
            role="menuitem"
            className="menu__item"
            onClick={() => openPathDialog('rename', contextFile)}
          >
            <Pencil size={13} aria-hidden="true" />
            Rename…
          </button>
          <button
            type="button"
            role="menuitem"
            className="menu__item"
            onClick={() => openPathDialog('duplicate', contextFile)}
          >
            <Copy size={13} aria-hidden="true" />
            Duplicate…
          </button>
          <button
            type="button"
            role="menuitem"
            className="menu__item"
            onClick={() => void copyRelativePath(contextFile)}
          >
            <ClipboardCopy size={13} aria-hidden="true" />
            Copy relative path
          </button>
          {contextFile.language === 'html' ? (
            <button
              type="button"
              role="menuitem"
              className="menu__item"
              disabled={contextFile.id === workspace.entryFileId}
              onClick={() => {
                setEntryFile(contextFile.id);
                setContextMenu(null);
              }}
            >
              <Star size={13} aria-hidden="true" />
              Set as entry page
            </button>
          ) : null}
          <div className="menu__separator" role="separator" />
          <button
            type="button"
            role="menuitem"
            className="menu__item"
            onClick={() => {
              setDeleteTarget(contextFile);
              setContextMenu(null);
            }}
          >
            <Trash2 size={13} aria-hidden="true" />
            Delete…
          </button>
        </div>
      ) : null}

      <div className="editor-surface">
        {!activeProject ? (
          <div className="editor-empty" role="region" aria-label="No active project">
            <FilePlus2 size={22} strokeWidth={1.5} aria-hidden="true" />
            <div className="editor-empty__title">No active project</div>
            <p className="editor-empty__description">
              Create a new project or import an existing website folder or ZIP archive.
            </p>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
              {onNewProject ? (
                <button
                  type="button"
                  className="ui-button ui-button--bordered"
                  onClick={onNewProject}
                >
                  <Plus size={13} strokeWidth={1.9} />
                  New project
                </button>
              ) : null}
              {onOpenImport ? (
                <button
                  type="button"
                  className="ui-button ui-button--bordered"
                  onClick={onOpenImport}
                >
                  Import project
                </button>
              ) : null}
            </div>
          </div>
        ) : !activeFile ? (
          <div className="editor-empty" role="region" aria-label="Empty workspace">
            <FilePlus2 size={22} strokeWidth={1.5} aria-hidden="true" />
            <div className="editor-empty__title">Workspace has no files</div>
            <p className="editor-empty__description">
              Create an HTML, CSS, JavaScript, JSON, or Markdown file to begin editing.
            </p>
            <button
              type="button"
              className="ui-button ui-button--bordered"
              onClick={() => openPathDialog('create')}
            >
              <Plus size={13} strokeWidth={1.9} />
              Create file
            </button>
          </div>
        ) : isMobileEditor ? (
          <CodeMirrorEditor
            file={activeFile.id}
            language={activeFile.language}
            value={activeFile.content}
            theme={theme}
            fontSize={fontSize}
            tabSize={tabSize}
            wordWrap={wordWrap}
            lineNumbers={lineNumbers}
            navigation={navigation}
            onChange={setFileContent}
            onCursorChange={(line, column) => {
              const position = { line, column };
              setPosition(position);
              setMobileCursor(activeFile.id, position);
            }}
          />
        ) : (
          <Suspense
            fallback={
              <div className="editor-loading" role="status" aria-live="polite">
                Loading editor…
              </div>
            }
          >
            <MonacoEditor
              projectId={workspace.id}
              files={files}
              activeFileId={activeFile.id}
              theme={theme}
              settings={{
                fontSize,
                fontFamily,
                tabSize,
                wordWrap,
                lineNumbers,
                minimap,
                autoCloseBrackets,
                autoIndent,
              }}
              navigation={navigation}
              onChange={setFileContent}
              onCursorChange={setPosition}
              onProblems={setStaticProblems}
            />
          </Suspense>
        )}
      </div>
      <div className="editor-hint">
        {isMobileEditor
          ? 'Mobile editor. Tap Preview to test the result.'
          : 'Ctrl+Enter rerun · Ctrl+S save · Ctrl+Tab switch files · Ctrl+B preview · Right-click or double-click a tab'}
      </div>

      <Dialog
        open={pathDialog !== null}
        title={
          pathDialog?.mode === 'create'
            ? 'New file'
            : pathDialog?.mode === 'duplicate'
              ? 'Duplicate file'
              : 'Rename file'
        }
        description="Paths keep their case and folders. Supported: .html, .htm, .css, .js, .mjs, .jsx, .ts, .tsx, .json, .md, .markdown."
        onClose={() => setPathDialog(null)}
        footer={
          <>
            <button
              type="button"
              className="ui-button ui-button--bordered"
              onClick={() => setPathDialog(null)}
            >
              Cancel
            </button>
            <button type="button" className="ui-button ui-button--primary" onClick={submitPath}>
              {pathDialog?.mode === 'create'
                ? 'Create file'
                : pathDialog?.mode === 'duplicate'
                  ? 'Duplicate file'
                  : 'Rename file'}
            </button>
          </>
        }
      >
        <div className="field">
          <label className="field__label" htmlFor="editor-file-path">
            File path
            <span className="field__hint">Example: pages/about.html</span>
          </label>
          <div className="field__control">
            <input
              id="editor-file-path"
              className="ui-input"
              value={pathDialog?.value ?? ''}
              autoFocus
              spellCheck={false}
              onChange={(event) =>
                setPathDialog((current) =>
                  current ? { ...current, value: event.target.value } : current,
                )
              }
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  submitPath();
                }
              }}
            />
          </div>
        </div>
        {pathDialog?.mode === 'rename' ? (
          <div className="dialog-note" role="note">
            Other files may still reference the previous path; references are not updated automatically.
          </div>
        ) : null}
        {dialogError ? (
          <div className="dialog-note dialog-note--error" role="alert">
            {dialogError}
          </div>
        ) : null}
      </Dialog>

      <Dialog
        open={deleteTarget !== null}
        title="Delete file?"
        description={
          deleteTarget
            ? `${deleteTarget.path} will be removed from the workspace. You can undo right after from the toast.`
            : undefined
        }
        onClose={() => setDeleteTarget(null)}
        footer={
          <>
            <button
              type="button"
              className="ui-button ui-button--bordered"
              onClick={() => setDeleteTarget(null)}
            >
              Cancel
            </button>
            <button type="button" className="ui-button ui-button--danger" onClick={confirmDelete}>
              Delete file
            </button>
          </>
        }
      >
        <div className="dialog-note">
          Export a ZIP first if you want to keep a copy of this file.
        </div>
      </Dialog>
    </section>
  );
}
