import { useEffect, useRef, useState } from 'react';
import {
  Braces,
  Check,
  ChevronDown,
  Copy,
  FileCode2,
  FileJson,
  FileText,
  Hash,
  Pencil,
  Plus,
  Star,
  Trash2,
} from 'lucide-react';
import type { ProjectFile, ProjectLanguage } from '@/types';
import { ProjectPathError } from '@/services/project/project-paths';
import { LANGUAGE_COLOR_VAR, LANGUAGE_LABEL } from '@/services/project/project-types';
import { orderedProjectFiles } from '@/services/project/virtual-filesystem';
import { useDiagnosticsStore } from '@/stores/diagnostics-store';
import { useEditorStore } from '@/stores/editor-store';
import { useSettingsStore } from '@/stores/settings-store';
import { useWorkspaceStore } from '@/stores/workspace-store';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { Dialog } from '@/components/Dialog';
import { CodeMirrorEditor } from './CodeMirrorEditor';
import { MonacoEditor } from './MonacoEditor';

const LANGUAGE_ICONS: Record<ProjectLanguage, typeof FileCode2> = {
  html: FileCode2,
  css: Hash,
  javascript: Braces,
  json: FileJson,
  markdown: FileText,
};

type PathDialog = { mode: 'create' | 'rename'; fileId: string; value: string };

export function EditorPane() {
  const workspace = useWorkspaceStore((state) => state.workspace);
  const setFileContent = useWorkspaceStore((state) => state.setFileContent);
  const createFile = useWorkspaceStore((state) => state.createFile);
  const renameFile = useWorkspaceStore((state) => state.renameFile);
  const duplicateFile = useWorkspaceStore((state) => state.duplicateFile);
  const deleteFile = useWorkspaceStore((state) => state.deleteFile);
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

  const files = orderedProjectFiles(workspace);
  const activeFile = workspace.files[workspace.activeFileId] ?? files[0] ?? null;
  const activeFileId = activeFile?.id ?? '';

  const [pathDialog, setPathDialog] = useState<PathDialog | null>(null);
  const [dialogError, setDialogError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ProjectFile | null>(null);
  const [actionsOpen, setActionsOpen] = useState(false);
  const [listOpen, setListOpen] = useState(false);

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const actionsRef = useRef<HTMLDivElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);

  const selectFile = (fileId: string) => {
    if (!workspace.files[fileId]) return;
    selectWorkspaceFile(fileId);
    update({ activeFile: fileId });
    setListOpen(false);
    setActionsOpen(false);
  };

  useEffect(() => {
    const scroller = scrollRef.current;
    if (!scroller) return undefined;
    const onWheel = (event: WheelEvent) => {
      if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
      if (scroller.scrollWidth <= scroller.clientWidth) return;
      event.preventDefault();
      scroller.scrollLeft += event.deltaY;
    };
    scroller.addEventListener('wheel', onWheel, { passive: false });
    return () => scroller.removeEventListener('wheel', onWheel);
  }, []);

  useEffect(() => {
    const activeTab = scrollRef.current?.querySelector<HTMLElement>('[aria-selected="true"]');
    activeTab?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [activeFileId]);

  useEffect(() => {
    if (!actionsOpen && !listOpen) return undefined;
    const onPointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (actionsOpen && !actionsRef.current?.contains(target)) setActionsOpen(false);
      if (listOpen && !listRef.current?.contains(target)) setListOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setActionsOpen(false);
      setListOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [actionsOpen, listOpen]);

  const openPathDialog = (mode: 'create' | 'rename') => {
    setDialogError(null);
    setActionsOpen(false);
    if (mode === 'create') {
      setPathDialog({ mode, fileId: '', value: 'new-file.html' });
    } else if (activeFile) {
      setPathDialog({ mode, fileId: activeFile.id, value: activeFile.path });
    }
  };

  const submitPath = () => {
    if (!pathDialog) return;
    try {
      if (pathDialog.mode === 'create') {
        const created = createFile(pathDialog.value);
        update({ activeFile: created.id });
      } else {
        renameFile(pathDialog.fileId, pathDialog.value);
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

  const duplicateActive = () => {
    if (!activeFile) return;
    const copy = duplicateFile(activeFile.id);
    setActionsOpen(false);
    if (copy) update({ activeFile: copy.id });
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    deleteFile(deleteTarget.id);
    const next = useWorkspaceStore.getState().workspace;
    update({ activeFile: next.files[next.activeFileId]?.id ?? '' });
    setDeleteTarget(null);
    setActionsOpen(false);
  };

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
        <div className="editor-tabs" role="tablist" aria-label="Project files" ref={scrollRef}>
          {files.map((file, index) => {
            const Icon = LANGUAGE_ICONS[file.language];
            const selected = file.id === activeFileId;
            const isEntry = file.id === workspace.entryFileId;
            return (
              <button
                key={file.id}
                type="button"
                role="tab"
                aria-selected={selected}
                className="editor-tab"
                style={{ ['--tab-accent' as string]: LANGUAGE_COLOR_VAR[file.language] }}
                onClick={() => selectFile(file.id)}
                onDoubleClick={() => {
                  setDialogError(null);
                  setPathDialog({ mode: 'rename', fileId: file.id, value: file.path });
                }}
                title={`${file.path} · ${LANGUAGE_LABEL[file.language]}${
                  index < 9 ? ` · Ctrl+${index + 1}` : ''
                }`}
              >
                <span className="editor-tab__icon">
                  <Icon size={13} strokeWidth={1.8} aria-hidden="true" />
                </span>
                <span className="editor-tab__name">{file.path}</span>
                {isEntry ? (
                  <span className="editor-tab__entry" title="Preview entry page">
                    entry
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>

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
              data-tooltip="All files"
              onClick={() => {
                setListOpen((open) => !open);
                setActionsOpen(false);
              }}
            >
              <ChevronDown size={13} strokeWidth={1.9} />
            </button>
            {listOpen ? (
              <div className="menu editor-file-menu" role="menu" aria-label="Project files">
                {files.map((file) => (
                  <button
                    key={file.id}
                    type="button"
                    role="menuitemradio"
                    aria-checked={file.id === activeFileId}
                    className="menu__item"
                    onClick={() => selectFile(file.id)}
                  >
                    <span
                      className="editor-file-menu__dot"
                      style={{ background: LANGUAGE_COLOR_VAR[file.language] }}
                      aria-hidden="true"
                    />
                    <span className="editor-file-menu__path">{file.path}</span>
                    {file.id === workspace.entryFileId ? <Star size={11} aria-hidden="true" /> : null}
                    {file.id === activeFileId ? <Check size={11} aria-hidden="true" /> : null}
                  </button>
                ))}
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
              }}
            >
              <Pencil size={13} strokeWidth={1.9} />
            </button>
            {actionsOpen ? (
              <div className="menu" role="menu" aria-label="File actions">
                <button
                  type="button"
                  role="menuitem"
                  className="menu__item"
                  disabled={!activeFile}
                  onClick={() => openPathDialog('rename')}
                >
                  <Pencil size={13} aria-hidden="true" />
                  Rename file…
                </button>
                <button
                  type="button"
                  role="menuitem"
                  className="menu__item"
                  disabled={!activeFile}
                  onClick={duplicateActive}
                >
                  <Copy size={13} aria-hidden="true" />
                  Duplicate file
                </button>
                <button
                  type="button"
                  role="menuitem"
                  className="menu__item"
                  disabled={!activeFile || activeFile.language !== 'html' || activeFile.id === workspace.entryFileId}
                  onClick={() => {
                    if (activeFile) setEntryFile(activeFile.id);
                    setActionsOpen(false);
                  }}
                >
                  <Star size={13} aria-hidden="true" />
                  Use as preview entry
                </button>
                <div className="menu__separator" role="separator" />
                <button
                  type="button"
                  role="menuitem"
                  className="menu__item"
                  disabled={!activeFile || files.length <= 1}
                  onClick={() => {
                    setDeleteTarget(activeFile);
                    setActionsOpen(false);
                  }}
                >
                  <Trash2 size={13} aria-hidden="true" />
                  Delete file…
                </button>
              </div>
            ) : null}
          </div>
        </div>
      </div>

      <div className="editor-surface">
        {activeFile && isMobileEditor ? (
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
            onChange={(value) => setFileContent(activeFile.id, value)}
            onCursorChange={(line, column) => {
              const position = { line, column };
              setPosition(position);
              setMobileCursor(activeFile.id, position);
            }}
          />
        ) : activeFile ? (
          <MonacoEditor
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
        ) : null}
      </div>
      <div className="editor-hint">
        {isMobileEditor
          ? 'Mobile editor. Tap Preview to test the result.'
          : 'Ctrl+Enter rerun · Ctrl+S save · Ctrl+1–9 switch files · Double-click a tab to rename'}
      </div>

      <Dialog
        open={pathDialog !== null}
        title={pathDialog?.mode === 'create' ? 'New file' : 'Rename file'}
        description="Paths keep their case and folders. Supported: HTML, CSS, JS, MJS, JSON, MD."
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
              {pathDialog?.mode === 'create' ? 'Create file' : 'Rename file'}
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
            ? `${deleteTarget.path} will be removed from the workspace. This cannot be undone.`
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
