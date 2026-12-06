import { Braces, FileCode2, Hash } from 'lucide-react';
import { SOURCE_FILES } from '@/constants/files';
import { useDiagnosticsStore } from '@/stores/diagnostics-store';
import { useEditorStore } from '@/stores/editor-store';
import { useSettingsStore } from '@/stores/settings-store';
import { useWorkspaceStore } from '@/stores/workspace-store';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import type { SourceFileId } from '@/types';
import { CodeMirrorEditor } from './CodeMirrorEditor';
import { MonacoEditor } from './MonacoEditor';

const TAB_ICONS = {
  html: FileCode2,
  css: Hash,
  js: Braces,
} as const;

export function EditorPane() {
  const sources = useWorkspaceStore((state) => state.sources);
  const setSource = useWorkspaceStore((state) => state.setSource);
  const activeFile = useSettingsStore((state) => state.activeFile);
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
  const setStaticProblems = useDiagnosticsStore((state) => state.setStaticProblems);
  const isMobileEditor = useMediaQuery('(max-width: 900px)');

  const selectFile = (file: SourceFileId) => {
    update({ activeFile: file });
  };

  return (
    <section
      className="editor-pane"
      aria-label="Source editor"
      onKeyDown={(event) => {
        if (!(event.ctrlKey || event.metaKey) || !/^[1-3]$/.test(event.key)) return;
        event.preventDefault();
        const target = SOURCE_FILES[Number(event.key) - 1];
        if (target) selectFile(target.id);
      }}
    >
      <div className="editor-tabs" role="tablist" aria-label="Source files">
        {SOURCE_FILES.map((file) => {
          const Icon = TAB_ICONS[file.id];
          const selected = file.id === activeFile;
          return (
            <button
              key={file.id}
              type="button"
              role="tab"
              aria-selected={selected}
              className="editor-tab"
              style={{ ['--tab-accent' as string]: file.colorVar }}
              onClick={() => selectFile(file.id)}
              data-tooltip={`${file.name} · Ctrl+${SOURCE_FILES.indexOf(file) + 1}`}
            >
              <span className="editor-tab__icon">
                <Icon size={13} strokeWidth={1.8} aria-hidden="true" />
              </span>
              {file.name}
            </button>
          );
        })}
      </div>

      <div className="editor-surface">
        {isMobileEditor ? (
          <CodeMirrorEditor
            file={activeFile}
            value={sources[activeFile]}
            theme={theme}
            fontSize={fontSize}
            tabSize={tabSize}
            wordWrap={wordWrap}
            lineNumbers={lineNumbers}
            navigation={navigation}
            onChange={(value) => setSource(activeFile, value)}
            onCursorChange={(line, column) => setPosition({ line, column })}
          />
        ) : (
          <MonacoEditor
            sources={sources}
            activeFile={activeFile}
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
            onChange={setSource}
            onCursorChange={setPosition}
            onProblems={setStaticProblems}
          />
        )}
      </div>
      <div className="editor-hint">
        {isMobileEditor
          ? 'Mobile editor. Tap Preview to test the result.'
          : 'Ctrl+Enter rerun · Ctrl+S save · Ctrl+1–3 switch files'}
      </div>
    </section>
  );
}
