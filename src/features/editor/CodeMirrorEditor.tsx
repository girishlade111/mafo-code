import { useEffect, useRef } from 'react';
import type { Extension } from '@codemirror/state';
import type { EditorView as EditorViewType, ViewUpdate } from '@codemirror/view';
import type { NavigationRequest, ProjectLanguage, ThemeName } from '@/types';
import { abbreviationAtCursor, expandAbbreviation } from '@/services/editor/emmet';
import { useEditorStore } from '@/stores/editor-store';

const EMMET_LANGUAGES = new Set<ProjectLanguage>(['html', 'jsx', 'tsx']);

interface CodeMirrorEditorProps {
  file: string;
  language: ProjectLanguage;
  value: string;
  theme: ThemeName;
  fontSize: number;
  tabSize: number;
  wordWrap: boolean;
  lineNumbers: boolean;
  navigation: NavigationRequest | null;
  onChange: (fileId: string, value: string) => void;
  onCursorChange: (line: number, column: number) => void;
}

const LANGUAGE_LOADERS: Record<ProjectLanguage, () => Promise<Extension>> = {
  html: () => import('@codemirror/lang-html').then((module) => module.html()),
  css: () => import('@codemirror/lang-css').then((module) => module.css()),
  javascript: () =>
    import('@codemirror/lang-javascript').then((module) => module.javascript()),
  jsx: () =>
    import('@codemirror/lang-javascript').then((module) => module.javascript({ jsx: true })),
  typescript: () =>
    import('@codemirror/lang-javascript').then((module) => module.javascript({ typescript: true })),
  tsx: () =>
    import('@codemirror/lang-javascript').then((module) =>
      module.javascript({ jsx: true, typescript: true }),
    ),
  json: () => import('@codemirror/lang-json').then((module) => module.json()),
  markdown: () => import('@codemirror/lang-markdown').then((module) => module.markdown()),
};

export function CodeMirrorEditor({
  file,
  language,
  value,
  theme,
  fontSize,
  tabSize,
  wordWrap,
  lineNumbers,
  navigation,
  onChange,
  onCursorChange,
}: CodeMirrorEditorProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const viewRef = useRef<EditorViewType | null>(null);
  const activeFileRef = useRef(file);
  const onChangeRef = useRef(onChange);
  const onCursorRef = useRef(onCursorChange);
  const valueRef = useRef(value);

  activeFileRef.current = file;
  onChangeRef.current = onChange;
  onCursorRef.current = onCursorChange;
  valueRef.current = value;

  useEffect(() => {
    let cancelled = false;
    const targetFileId = file;
    const host = hostRef.current;
    if (!host) return undefined;

    (async () => {
      const [
        { EditorView, basicSetup, keymap },
        { EditorState, Compartment },
        { deleteLine },
        { gotoLine, selectNextOccurrence, selectSelectionMatches },
        languageExtension,
      ] = await Promise.all([
        import('@codemirror/view').then(async (view) => ({
          EditorView: view.EditorView,
          keymap: view.keymap,
          basicSetup: (await import('codemirror')).basicSetup,
        })),
        import('@codemirror/state'),
        import('@codemirror/commands'),
        import('@codemirror/search'),
        LANGUAGE_LOADERS[language](),
      ]);
      if (cancelled) return;

      const themeCompartment = new Compartment();
      const languageCompartment = new Compartment();

      const themeExtension =
        theme === 'dark'
          ? EditorView.theme(
              {
                '&': { color: '#d5d5d5', backgroundColor: '#18191a', height: '100%' },
                '.cm-content': { caretColor: '#d5d5d5' },
                '.cm-cursor, .cm-dropCursor': { borderLeftColor: '#d5d5d5' },
                '&.cm-focused .cm-selectionBackground, .cm-selectionBackground, .cm-content ::selection':
                  { backgroundColor: '#2a3038' },
                '.cm-gutters': {
                  backgroundColor: '#18191a',
                  color: '#5d5f60',
                  border: 'none',
                },
                '.cm-activeLineGutter': { backgroundColor: '#1f2021', color: '#a5a5a5' },
                '.cm-activeLine': { backgroundColor: '#1f2021' },
                '.cm-lineNumbers .cm-gutterElement': { padding: '0 8px 0 6px' },
                '.cm-tooltip': {
                  backgroundColor: '#202122',
                  border: '1px solid #38393a',
                  color: '#d5d5d5',
                },
                '.cm-panels': { backgroundColor: '#202122', color: '#d5d5d5' },
                '.cm-searchMatch': { backgroundColor: '#3a4350' },
              },
              { dark: true },
            )
          : EditorView.theme(
              {
                '&': { color: '#252525', backgroundColor: '#ffffff', height: '100%' },
                '.cm-content': { caretColor: '#252525' },
                '.cm-cursor, .cm-dropCursor': { borderLeftColor: '#252525' },
                '&.cm-focused .cm-selectionBackground, .cm-selectionBackground, .cm-content ::selection':
                  { backgroundColor: '#dbe7f4' },
                '.cm-gutters': { backgroundColor: '#ffffff', color: '#adadad', border: 'none' },
                '.cm-activeLineGutter': { backgroundColor: '#f7f7f7', color: '#555555' },
                '.cm-activeLine': { backgroundColor: '#f7f7f7' },
                '.cm-tooltip': {
                  backgroundColor: '#ffffff',
                  border: '1px solid #dcdcdc',
                  color: '#252525',
                },
                '.cm-panels': { backgroundColor: '#f5f5f5', color: '#252525' },
                '.cm-searchMatch': { backgroundColor: '#dbe7f4' },
              },
              { dark: false },
            );

      const savedCursor = useEditorStore.getState().mobileCursor[targetFileId];
      const docText = valueRef.current;
      let initialAnchor = 0;
      if (savedCursor) {
        const lines = docText.split('\n');
        const clampedLine = Math.min(Math.max(1, savedCursor.line), lines.length);
        let offset = 0;
        for (let i = 0; i < clampedLine - 1; i += 1) {
          offset += lines[i].length + 1;
        }
        const lineLen = lines[clampedLine - 1]?.length ?? 0;
        initialAnchor = offset + Math.min(lineLen, Math.max(0, savedCursor.column - 1));
      }

      const extensions: Extension[] = [
        basicSetup,
        // Extra editor commands on top of basicSetup (which already has
        // find/replace, undo/redo, comment, move/copy line, fold, completion).
        keymap.of([
          { key: 'Mod-d', run: selectNextOccurrence, preventDefault: true },
          { key: 'Mod-Shift-l', run: selectSelectionMatches, preventDefault: true },
          { key: 'Mod-Shift-k', run: deleteLine, preventDefault: true },
          { key: 'Mod-Alt-g', run: gotoLine, preventDefault: true },
          {
            key: 'Tab',
            run: (view) => {
              if (!EMMET_LANGUAGES.has(language)) return false;
              const head = view.state.selection.main.head;
              const line = view.state.doc.lineAt(head);
              const before = line.text.slice(0, head - line.from);
              const candidate = abbreviationAtCursor(before);
              const expanded = candidate ? expandAbbreviation(candidate.text) : null;
              if (!candidate || !expanded) return false;
              const from = line.from + candidate.start;
              view.dispatch({
                changes: { from, to: head, insert: expanded },
                selection: { anchor: from + expanded.length },
              });
              return true;
            },
          },
        ]),
        languageCompartment.of(languageExtension),
        themeCompartment.of(themeExtension),
        EditorView.updateListener.of((update: ViewUpdate) => {
          if (cancelled || activeFileRef.current !== targetFileId) return;
          if (update.docChanged) {
            onChangeRef.current(targetFileId, update.state.doc.toString());
          }
          if (update.selectionSet || update.docChanged) {
            const head = update.state.selection.main.head;
            const line = update.state.doc.lineAt(head);
            onCursorRef.current(line.number, head - line.from + 1);
          }
        }),
        EditorView.theme({
          '&': { fontSize: `${fontSize}px` },
          '.cm-scroller': {
            fontFamily: '"JetBrains Mono", "Cascadia Code", Consolas, monospace',
            lineHeight: '1.55',
          },
          '.cm-content': {
            padding: '8px 0',
          },
          '.cm-gutters': { display: lineNumbers ? 'flex' : 'none' },
          '.cm-line': { padding: '0 10px' },
        }),
        EditorState.tabSize.of(tabSize),
      ];
      if (wordWrap) {
        extensions.push(EditorView.lineWrapping);
      }

      const state = EditorState.create({
        doc: docText,
        selection: { anchor: initialAnchor },
        extensions,
      });

      const view = new EditorView({ state, parent: host });
      viewRef.current = view;
      const head = view.state.selection.main.head;
      const line = view.state.doc.lineAt(head);
      onCursorRef.current(line.number, head - line.from + 1);
    })().catch(() => {
      if (!host) return;
      host.innerHTML =
        '<div class="editor-error"><div class="editor-error__title">Mobile editor could not load</div><div>Reload the page to try again.</div></div>';
    });

    return () => {
      cancelled = true;
      viewRef.current?.destroy();
      viewRef.current = null;
    };
  }, [file, language, theme, fontSize, tabSize, wordWrap, lineNumbers]);

  useEffect(() => {
    const view = viewRef.current;
    if (!view || activeFileRef.current !== file) return;
    const current = view.state.doc.toString();
    if (current === value) return;
    view.dispatch({
      changes: { from: 0, to: view.state.doc.length, insert: value },
    });
  }, [file, value]);

  useEffect(() => {
    const view = viewRef.current;
    if (!view || !navigation || navigation.file !== file) return;
    const lineNumber = Math.min(Math.max(1, navigation.line), view.state.doc.lines);
    const line = view.state.doc.line(lineNumber);
    const position = Math.min(line.to, line.from + Math.max(0, navigation.column - 1));
    view.dispatch({
      selection: { anchor: position },
      scrollIntoView: true,
    });
    view.focus();
  }, [navigation, file]);

  return <div ref={hostRef} className="cm-host" data-testid="codemirror-host" />;
}
