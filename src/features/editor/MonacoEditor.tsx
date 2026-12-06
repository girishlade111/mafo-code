import { useEffect, useRef } from 'react';
import { SOURCE_FILE_MAP, SOURCE_FILES } from '@/constants/files';
import type { EditorPosition, NavigationRequest, Problem, SourceFileId, SourceFiles, ThemeName } from '@/types';
import { FONT_FAMILY_STACKS, type Preferences } from '@/features/settings/preferences';
import { configureMonaco, monaco, MONACO_THEME } from './monaco-setup';

interface MonacoEditorProps {
  sources: SourceFiles;
  activeFile: SourceFileId;
  theme: ThemeName;
  settings: Pick<
    Preferences,
    'fontSize' | 'fontFamily' | 'tabSize' | 'wordWrap' | 'lineNumbers' | 'minimap' | 'autoCloseBrackets' | 'autoIndent'
  >;
  navigation: NavigationRequest | null;
  onChange: (file: SourceFileId, value: string) => void;
  onCursorChange: (position: EditorPosition) => void;
  onProblems: (problems: Problem[]) => void;
}

const MODEL_URIS: Record<SourceFileId, string> = {
  html: 'file:///index.html',
  css: 'file:///style.css',
  js: 'file:///script.js',
};

function markerSeverityToProblem(severity: number): Problem['severity'] {
  if (severity >= monaco.MarkerSeverity.Error) return 'error';
  if (severity >= monaco.MarkerSeverity.Warning) return 'warning';
  return 'info';
}

function collectProblems(models: Record<SourceFileId, monaco.editor.ITextModel>): Problem[] {
  const problems: Problem[] = [];
  for (const file of ['html', 'css', 'js'] as SourceFileId[]) {
    const model = models[file];
    const markers = monaco.editor.getModelMarkers({ resource: model.uri });
    for (const marker of markers) {
      if (!marker.message) continue;
      problems.push({
        id: `${file}:${marker.startLineNumber}:${marker.startColumn}:${marker.severity}:${marker.message}`,
        severity: markerSeverityToProblem(marker.severity),
        origin: 'language',
        sourceLabel: SOURCE_FILE_MAP[file].language,
        file,
        line: marker.startLineNumber,
        column: marker.startColumn,
        message: marker.message,
        detail: marker.source ? `Rule: ${marker.source}` : undefined,
      });
    }
  }
  return problems;
}

export function MonacoEditor({
  sources,
  activeFile,
  theme,
  settings,
  navigation,
  onChange,
  onCursorChange,
  onProblems,
}: MonacoEditorProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const editorRef = useRef<monaco.editor.IStandaloneCodeEditor | null>(null);
  const modelsRef = useRef<Record<SourceFileId, monaco.editor.ITextModel> | null>(null);
  const onChangeRef = useRef(onChange);
  const onCursorRef = useRef(onCursorChange);
  const onProblemsRef = useRef(onProblems);

  onChangeRef.current = onChange;
  onCursorRef.current = onCursorChange;
  onProblemsRef.current = onProblems;

  useEffect(() => {
    configureMonaco();
    const host = hostRef.current;
    if (!host) return undefined;

    const models = {} as Record<SourceFileId, monaco.editor.ITextModel>;
    for (const meta of SOURCE_FILES) {
      const uri = monaco.Uri.parse(MODEL_URIS[meta.id]);
      const existing = monaco.editor.getModel(uri);
      models[meta.id] =
        existing ?? monaco.editor.createModel(sources[meta.id], meta.monacoLanguage, uri);
    }
    modelsRef.current = models;

    const initial = models[activeFile] ?? models.html;
    const editor = monaco.editor.create(host, {
      model: initial,
      theme: MONACO_THEME[theme],
      automaticLayout: true,
      fontFamily: FONT_FAMILY_STACKS[settings.fontFamily],
      fontSize: settings.fontSize,
      lineHeight: Math.round(settings.fontSize * 1.6),
      tabSize: settings.tabSize,
      wordWrap: settings.wordWrap ? 'on' : 'off',
      lineNumbers: settings.lineNumbers ? 'on' : 'off',
      minimap: { enabled: settings.minimap },
      autoClosingBrackets: settings.autoCloseBrackets ? 'languageDefined' : 'never',
      autoIndent: settings.autoIndent ? 'full' : 'none',
      padding: { top: 8, bottom: 12 },
      scrollBeyondLastLine: false,
      smoothScrolling: true,
      cursorBlinking: 'smooth',
      cursorSmoothCaretAnimation: 'on',
      renderLineHighlight: 'line',
      renderWhitespace: 'selection',
      guides: { indentation: true, bracketPairs: false },
      bracketPairColorization: { enabled: true },
      fixedOverflowWidgets: true,
      overviewRulerBorder: false,
      hideCursorInOverviewRuler: true,
      scrollbar: {
        verticalScrollbarSize: 10,
        horizontalScrollbarSize: 10,
        useShadows: false,
      },
      suggest: { showWords: true },
      quickSuggestions: { other: true, comments: false, strings: false },
      stickyScroll: { enabled: false },
      contextmenu: true,
      mouseWheelZoom: false,
    });
    editorRef.current = editor;

    const contentSubscription = editor.onDidChangeModelContent(() => {
      const model = editor.getModel();
      if (!model) return;
      const entry = (Object.entries(models) as Array<[SourceFileId, monaco.editor.ITextModel]>).find(
        ([, candidate]) => candidate === model,
      );
      if (entry) onChangeRef.current(entry[0], model.getValue());
    });

    const cursorSubscription = editor.onDidChangeCursorPosition((event) => {
      onCursorRef.current({ line: event.position.lineNumber, column: event.position.column });
    });

    const markerSubscription = monaco.editor.onDidChangeMarkers(() => {
      onProblemsRef.current(collectProblems(models));
    });

    onProblemsRef.current(collectProblems(models));

    return () => {
      contentSubscription.dispose();
      cursorSubscription.dispose();
      markerSubscription.dispose();
      editor.dispose();
      editorRef.current = null;
      for (const model of Object.values(models)) {
        model.dispose();
      }
      modelsRef.current = null;
    };
    // The editor is intentionally created once; settings and sources are synced below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const editor = editorRef.current;
    const models = modelsRef.current;
    if (!editor || !models) return;
    const model = models[activeFile];
    if (model && editor.getModel() !== model) {
      editor.setModel(model);
      editor.focus();
    }
  }, [activeFile]);

  useEffect(() => {
    const models = modelsRef.current;
    if (!models) return;
    for (const meta of SOURCE_FILES) {
      const model = models[meta.id];
      if (model && model.getValue() !== sources[meta.id]) {
        model.setValue(sources[meta.id]);
      }
    }
  }, [sources]);

  useEffect(() => {
    const editor = editorRef.current;
    if (!editor) return;
    monaco.editor.setTheme(MONACO_THEME[theme]);
  }, [theme]);

  useEffect(() => {
    const editor = editorRef.current;
    if (!editor) return;
    editor.updateOptions({
      fontFamily: FONT_FAMILY_STACKS[settings.fontFamily],
      fontSize: settings.fontSize,
      lineHeight: Math.round(settings.fontSize * 1.6),
      tabSize: settings.tabSize,
      wordWrap: settings.wordWrap ? 'on' : 'off',
      lineNumbers: settings.lineNumbers ? 'on' : 'off',
      minimap: { enabled: settings.minimap },
      autoClosingBrackets: settings.autoCloseBrackets ? 'languageDefined' : 'never',
      autoIndent: settings.autoIndent ? 'full' : 'none',
    });
  }, [settings]);

  useEffect(() => {
    if (!navigation) return;
    const editor = editorRef.current;
    const models = modelsRef.current;
    if (!editor || !models) return;
    const model = models[navigation.file];
    if (!model) return;
    if (editor.getModel() !== model) editor.setModel(model);
    const position = {
      lineNumber: Math.min(Math.max(1, navigation.line), model.getLineCount()),
      column: Math.max(1, navigation.column),
    };
    editor.setPosition(position);
    editor.revealPositionInCenter(position, monaco.editor.ScrollType.Smooth);
    editor.focus();
  }, [navigation]);

  return <div ref={hostRef} className="monaco-host" data-testid="monaco-host" />;
}
