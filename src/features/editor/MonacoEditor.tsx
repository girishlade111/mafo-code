import { useEffect, useRef } from 'react';
import type {
  EditorPosition,
  NavigationRequest,
  Problem,
  ProjectFile,
  ThemeName,
} from '@/types';
import { FONT_FAMILY_STACKS, type Preferences } from '@/features/settings/preferences';
import { LANGUAGE_LABEL, MONACO_LANGUAGE } from '@/services/project/project-types';
import { configureMonaco, monaco, MONACO_THEME } from './monaco-setup';

interface MonacoEditorProps {
  files: ProjectFile[];
  activeFileId: string;
  theme: ThemeName;
  settings: Pick<
    Preferences,
    'fontSize' | 'fontFamily' | 'tabSize' | 'wordWrap' | 'lineNumbers' | 'minimap' | 'autoCloseBrackets' | 'autoIndent'
  >;
  navigation: NavigationRequest | null;
  onChange: (fileId: string, value: string) => void;
  onCursorChange: (position: EditorPosition) => void;
  onProblems: (problems: Problem[]) => void;
}

type ModelRegistry = Map<string, monaco.editor.ITextModel>;

function encodeProjectPath(path: string): string {
  return path
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/');
}

function modelUri(path: string): string {
  return `file:///project/${encodeProjectPath(path)}`;
}

function markerSeverityToProblem(severity: number): Problem['severity'] {
  if (severity >= monaco.MarkerSeverity.Error) return 'error';
  if (severity >= monaco.MarkerSeverity.Warning) return 'warning';
  return 'info';
}

function collectProblems(models: ModelRegistry, files: ProjectFile[]): Problem[] {
  const problems: Problem[] = [];
  for (const file of files) {
    const model = models.get(file.id);
    if (!model) continue;
    const markers = monaco.editor.getModelMarkers({ resource: model.uri });
    for (const marker of markers) {
      if (!marker.message) continue;
      problems.push({
        id: `${file.id}:${marker.startLineNumber}:${marker.startColumn}:${marker.severity}:${marker.message}`,
        severity: markerSeverityToProblem(marker.severity),
        origin: 'language',
        sourceLabel: LANGUAGE_LABEL[file.language],
        file: file.id,
        line: marker.startLineNumber,
        column: marker.startColumn,
        message: marker.message,
        detail: marker.source ? `Rule: ${marker.source}` : undefined,
      });
    }
  }
  return problems;
}

function findFileId(models: ModelRegistry, model: monaco.editor.ITextModel): string | null {
  for (const [id, candidate] of models) {
    if (candidate === model) return id;
  }
  return null;
}

export function MonacoEditor({
  files,
  activeFileId,
  theme,
  settings,
  navigation,
  onChange,
  onCursorChange,
  onProblems,
}: MonacoEditorProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const editorRef = useRef<monaco.editor.IStandaloneCodeEditor | null>(null);
  const modelsRef = useRef<ModelRegistry | null>(null);
  const filesRef = useRef<ProjectFile[]>(files);
  const onChangeRef = useRef(onChange);
  const onCursorRef = useRef(onCursorChange);
  const onProblemsRef = useRef(onProblems);

  filesRef.current = files;
  onChangeRef.current = onChange;
  onCursorRef.current = onCursorChange;
  onProblemsRef.current = onProblems;

  useEffect(() => {
    configureMonaco();
    const host = hostRef.current;
    if (!host) return undefined;

    const models: ModelRegistry = new Map();
    for (const file of filesRef.current) {
      const uri = monaco.Uri.parse(modelUri(file.path));
      const existing = monaco.editor.getModel(uri);
      models.set(
        file.id,
        existing ?? monaco.editor.createModel(file.content, MONACO_LANGUAGE[file.language], uri),
      );
    }
    modelsRef.current = models;

    const activeModel = models.get(activeFileId) ?? models.values().next().value;
    if (!activeModel) {
      modelsRef.current = models;
      return () => {
        for (const model of models.values()) model.dispose();
        modelsRef.current = null;
      };
    }

    const editor = monaco.editor.create(host, {
      model: activeModel,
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
      const registry = modelsRef.current;
      if (!model || !registry) return;
      const fileId = findFileId(registry, model);
      if (fileId) onChangeRef.current(fileId, model.getValue());
    });

    const cursorSubscription = editor.onDidChangeCursorPosition((event) => {
      onCursorRef.current({ line: event.position.lineNumber, column: event.position.column });
    });

    const markerSubscription = monaco.editor.onDidChangeMarkers(() => {
      const registry = modelsRef.current;
      if (!registry) return;
      onProblemsRef.current(collectProblems(registry, filesRef.current));
    });

    onProblemsRef.current(collectProblems(models, filesRef.current));

    return () => {
      contentSubscription.dispose();
      cursorSubscription.dispose();
      markerSubscription.dispose();
      editor.dispose();
      editorRef.current = null;
      for (const model of models.values()) {
        model.dispose();
      }
      modelsRef.current = null;
    };
    // The editor is intentionally created once; files and settings are synced below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Reconcile the model registry whenever the file set or paths change.
  useEffect(() => {
    const registry = modelsRef.current;
    if (!registry) return;
    const editor = editorRef.current;
    const currentIds = new Set(files.map((file) => file.id));

    for (const [id, model] of [...registry]) {
      if (!currentIds.has(id)) {
        if (editor?.getModel() === model) editor.setModel(null);
        registry.delete(id);
        model.dispose();
      }
    }

    for (const file of files) {
      const expected = monaco.Uri.parse(modelUri(file.path)).toString();
      const existing = registry.get(file.id);
      if (!existing) {
        const uri = monaco.Uri.parse(modelUri(file.path));
        const reuse = monaco.editor.getModel(uri);
        registry.set(
          file.id,
          reuse ?? monaco.editor.createModel(file.content, MONACO_LANGUAGE[file.language], uri),
        );
        continue;
      }
      if (existing.uri.toString() !== expected) {
        const wasActive = editor?.getModel() === existing;
        registry.delete(file.id);
        existing.dispose();
        const uri = monaco.Uri.parse(modelUri(file.path));
        const created = monaco.editor.createModel(
          file.content,
          MONACO_LANGUAGE[file.language],
          uri,
        );
        registry.set(file.id, created);
        if (wasActive) editor?.setModel(created);
        continue;
      }
      if (existing.getValue() !== file.content) {
        existing.setValue(file.content);
      }
    }

    const activeModel = registry.get(activeFileId);
    if (editor && activeModel && editor.getModel() !== activeModel) {
      editor.setModel(activeModel);
    }
    onProblemsRef.current(collectProblems(registry, files));
  }, [files, activeFileId]);

  useEffect(() => {
    const editor = editorRef.current;
    const models = modelsRef.current;
    if (!editor || !models) return;
    const model = models.get(activeFileId);
    if (model && editor.getModel() !== model) {
      editor.setModel(model);
      editor.focus();
    }
  }, [activeFileId]);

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
    const model = models.get(navigation.file);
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
