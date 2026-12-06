import { useEffect, useRef } from 'react';
import type { NavigationRequest, ProjectLanguage, ThemeName } from '@/types';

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
  onChange: (value: string) => void;
  onCursorChange: (line: number, column: number) => void;
}

type EditorViewInstance = import('@codemirror/view').EditorView;

const LANGUAGE_LOADERS: Record<ProjectLanguage, () => Promise<import('@codemirror/state').Extension>> = {
  html: () => import('@codemirror/lang-html').then((module) => module.html()),
  css: () => import('@codemirror/lang-css').then((module) => module.css()),
  javascript: () =>
    import('@codemirror/lang-javascript').then((module) => module.javascript()),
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
  const viewRef = useRef<EditorViewInstance | null>(null);
  const onChangeRef = useRef(onChange);
  const onCursorRef = useRef(onCursorChange);
  const valueRef = useRef(value);

  onChangeRef.current = onChange;
  onCursorRef.current = onCursorChange;
  valueRef.current = value;

  useEffect(() => {
    let cancelled = false;
    const host = hostRef.current;
    if (!host) return undefined;

    (async () => {
      const [{ EditorView, basicSetup }, { EditorState, Compartment }, language] =
        await Promise.all([
          import('@codemirror/view').then(async (view) => ({
            EditorView: view.EditorView,
            basicSetup: (await import('codemirror')).basicSetup,
          })),
          import('@codemirror/state'),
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

      const state = EditorState.create({
        doc: valueRef.current,
        extensions: [
          basicSetup,
          languageCompartment.of(language),
          themeCompartment.of(themeExtension),
          EditorView.updateListener.of((update) => {
            if (update.docChanged) {
              onChangeRef.current(update.state.doc.toString());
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
              whiteSpace: wordWrap ? 'pre-wrap' : 'pre',
            },
            '.cm-gutters': { display: lineNumbers ? 'flex' : 'none' },
            '.cm-line': { padding: '0 10px' },
          }),
          EditorState.tabSize.of(tabSize),
          EditorView.lineWrapping,
        ],
      });

      const view = new EditorView({ state, parent: host });
      viewRef.current = view;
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
    // Editor is recreated only when the file, language, theme, or display options change.
  }, [file, language, theme, fontSize, tabSize, wordWrap, lineNumbers]);

  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const current = view.state.doc.toString();
    if (current === value) return;
    view.dispatch({
      changes: { from: 0, to: view.state.doc.length, insert: value },
    });
  }, [value]);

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
