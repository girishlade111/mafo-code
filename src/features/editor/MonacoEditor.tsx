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
import { canFormatLanguage, formatSource } from '@/services/format/formatter';
import { abbreviationAtCursor, expandAbbreviation } from '@/services/editor/emmet';
import { notify } from '@/stores/notification-store';
import { configureMonaco, monaco, MONACO_THEME } from './monaco-setup';

const EMMET_LANGUAGES = new Set(['html', 'jsx', 'tsx']);

interface MonacoEditorProps {
  projectId: string;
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
type ViewStateRegistry = Map<string, monaco.editor.ICodeEditorViewState>;

function encodeProjectPath(path: string): string {
  return path
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/');
}

function modelUri(projectId: string, path: string): string {
  const ns = encodeURIComponent(projectId || 'default');
  return `file:///project/${ns}/${encodeProjectPath(path)}`;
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
    if (!model || model.isDisposed()) continue;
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

function createOrReuseModel(projectId: string, file: ProjectFile): monaco.editor.ITextModel {
  const uri = monaco.Uri.parse(modelUri(projectId, file.path));
  const existing = monaco.editor.getModel(uri);
  if (existing && !existing.isDisposed()) {
    if (existing.getValue() !== file.content) {
      existing.setValue(file.content);
    }
    return existing;
  }
  return monaco.editor.createModel(file.content, MONACO_LANGUAGE[file.language], uri);
}

export function MonacoEditor({
  projectId,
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
  const viewStatesRef = useRef<ViewStateRegistry>(new Map());
  const currentModelFileIdRef = useRef<string | null>(null);
  const currentProjectIdRef = useRef<string>(projectId);
  const suppressChangeRef = useRef(false);
  const filesRef = useRef<ProjectFile[]>(files);
  const onChangeRef = useRef(onChange);
  const onCursorRef = useRef(onCursorChange);
  const onProblemsRef = useRef(onProblems);
  const settingsRef = useRef(settings);

  filesRef.current = files;
  onChangeRef.current = onChange;
  onCursorRef.current = onCursorChange;
  onProblemsRef.current = onProblems;
  settingsRef.current = settings;

  const formatActiveModel = async () => {
    const editor = editorRef.current;
    const registry = modelsRef.current;
    if (!editor || !registry) return;
    const model = editor.getModel();
    if (!model) return;
    const fileId = findFileId(registry, model);
    if (!fileId) return;
    const file = filesRef.current.find((item) => item.id === fileId);
    if (!file) return;
    if (!canFormatLanguage(file.language)) {
      notify('info', `Formatting is not available for ${LANGUAGE_LABEL[file.language]} files.`);
      return;
    }
    const result = await formatSource(model.getValue(), file.language, {
      tabSize: settingsRef.current.tabSize,
    });
    if (!result.ok) {
      notify('error', result.error ?? 'Could not format this file.');
      return;
    }
    if (!result.changed) {
      notify('info', 'Already formatted.');
      return;
    }
    const position = editor.getPosition();
    const selection = editor.getSelection();
    suppressChangeRef.current = true;
    try {
      model.pushEditOperations(
        [],
        [{ range: model.getFullModelRange(), text: result.content }],
        () => null,
      );
    } finally {
      suppressChangeRef.current = false;
    }
    onChangeRef.current(fileId, result.content);
    if (position) editor.setPosition(position);
    if (selection) editor.setSelection(selection);
    notify('success', `Formatted ${file.path}.`);
  };

  useEffect(() => {
    configureMonaco();
    const host = hostRef.current;
    if (!host) return undefined;

    const models: ModelRegistry = new Map();
    const viewStates = viewStatesRef.current;
    modelsRef.current = models;
    currentProjectIdRef.current = projectId;

    const initialFile =
      filesRef.current.find((file) => file.id === activeFileId) ?? filesRef.current[0] ?? null;
    const initialModel = initialFile ? createOrReuseModel(projectId, initialFile) : null;
    if (initialFile && initialModel) {
      models.set(initialFile.id, initialModel);
      currentModelFileIdRef.current = initialFile.id;
    }

    const editor = monaco.editor.create(host, {
      model: initialModel,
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
      if (suppressChangeRef.current) return;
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

    // Shift+Alt+F formats the active file with Prettier (browser-side).
    // Ctrl+Shift+F is reserved for project-wide search (App.tsx).
    editor.addAction({
      id: 'cc-format-document',
      label: 'Format document',
      keybindings: [monaco.KeyMod.Shift | monaco.KeyMod.Alt | monaco.KeyCode.KeyF],
      run: () => {
        void formatActiveModel();
      },
    });

    // Emmet-style expansion on Tab for HTML/JSX files. Falls back to normal
    // indentation when the text before the cursor is not an abbreviation.
    editor.addAction({
      id: 'cc-emmet-expand',
      label: 'Expand abbreviation',
      keybindings: [monaco.KeyCode.Tab],
      run: () => {
        const model = editor.getModel();
        const position = editor.getPosition();
        const registry = modelsRef.current;
        if (!model || !position || !registry) return;
        const fileId = findFileId(registry, model);
        const file = fileId ? filesRef.current.find((item) => item.id === fileId) : null;
        if (!file || !EMMET_LANGUAGES.has(file.language)) {
          editor.trigger('emmet', 'type', { text: '\t' });
          return;
        }
        const lineText = model.getLineContent(position.lineNumber);
        const before = lineText.slice(0, position.column - 1);
        const candidate = abbreviationAtCursor(before);
        const expanded = candidate ? expandAbbreviation(candidate.text) : null;
        if (!candidate || !expanded) {
          editor.trigger('emmet', 'type', { text: '\t' });
          return;
        }
        const range = new monaco.Range(
          position.lineNumber,
          candidate.start + 1,
          position.lineNumber,
          position.column,
        );
        editor.executeEdits('emmet', [{ range, text: expanded }]);
        const endColumn = candidate.start + expanded.length + 1;
        editor.setPosition({ lineNumber: position.lineNumber, column: endColumn });
      },
    });

    onProblemsRef.current(collectProblems(models, filesRef.current));

    return () => {
      contentSubscription.dispose();
      cursorSubscription.dispose();
      markerSubscription.dispose();
      editor.dispose();
      editorRef.current = null;
      currentModelFileIdRef.current = null;
      viewStates.clear();
      for (const model of models.values()) {
        if (!model.isDisposed()) model.dispose();
      }
      modelsRef.current = null;
      onProblemsRef.current([]);
    };
    // The editor is intentionally created once; files and settings are synced below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Reconcile lazy Monaco models whenever project, files, or active file changes.
  useEffect(() => {
    const registry = modelsRef.current;
    const editor = editorRef.current;
    if (!registry || !editor) return;

    if (currentProjectIdRef.current !== projectId) {
      editor.setModel(null);
      currentModelFileIdRef.current = null;
      viewStatesRef.current.clear();
      for (const model of registry.values()) {
        if (!model.isDisposed()) model.dispose();
      }
      registry.clear();
      currentProjectIdRef.current = projectId;
    }

    const currentIds = new Set(files.map((file) => file.id));

    for (const [id, model] of [...registry]) {
      if (!currentIds.has(id)) {
        if (editor.getModel() === model) editor.setModel(null);
        if (currentModelFileIdRef.current === id) currentModelFileIdRef.current = null;
        registry.delete(id);
        viewStatesRef.current.delete(id);
        if (!model.isDisposed()) model.dispose();
      }
    }

    for (const file of files) {
      const existing = registry.get(file.id);
      if (!existing) {
        if (file.id === activeFileId) {
          registry.set(file.id, createOrReuseModel(projectId, file));
        }
        continue;
      }

      const expected = monaco.Uri.parse(modelUri(projectId, file.path)).toString();
      if (existing.uri.toString() !== expected) {
        const wasActive = editor.getModel() === existing;
        const savedViewState = wasActive ? editor.saveViewState() : viewStatesRef.current.get(file.id) ?? null;
        if (wasActive) editor.setModel(null);
        registry.delete(file.id);
        if (!existing.isDisposed()) existing.dispose();
        const created = createOrReuseModel(projectId, file);
        registry.set(file.id, created);
        if (savedViewState) viewStatesRef.current.set(file.id, savedViewState);
        if (wasActive) {
          editor.setModel(created);
          if (savedViewState) editor.restoreViewState(savedViewState);
          currentModelFileIdRef.current = file.id;
        }
        continue;
      }

      if (existing.getValue() !== file.content) {
        suppressChangeRef.current = true;
        try {
          existing.setValue(file.content);
        } finally {
          suppressChangeRef.current = false;
        }
      }
    }

    const activeFile = files.find((file) => file.id === activeFileId) ?? null;
    if (activeFile && !registry.has(activeFile.id)) {
      registry.set(activeFile.id, createOrReuseModel(projectId, activeFile));
    }

    const nextModel = activeFile ? registry.get(activeFile.id) ?? null : null;
    const prevId = currentModelFileIdRef.current;

    if (nextModel && editor.getModel() !== nextModel) {
      if (prevId && prevId !== activeFileId) {
        const prevState = editor.saveViewState();
        if (prevState) viewStatesRef.current.set(prevId, prevState);
      }
      editor.setModel(nextModel);
      currentModelFileIdRef.current = activeFile?.id ?? null;
      const nextState = activeFile ? viewStatesRef.current.get(activeFile.id) : null;
      if (nextState) editor.restoreViewState(nextState);
      const pos = editor.getPosition();
      if (pos) onCursorRef.current({ line: pos.lineNumber, column: pos.column });
      editor.focus();
    } else if (!nextModel && editor.getModel() !== null) {
      editor.setModel(null);
      currentModelFileIdRef.current = null;
    }

    onProblemsRef.current(collectProblems(registry, files));
  }, [projectId, files, activeFileId]);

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
    const targetFile = filesRef.current.find((file) => file.id === navigation.file);
    if (!targetFile) return;

    let model = models.get(targetFile.id);
    if (!model) {
      model = createOrReuseModel(currentProjectIdRef.current, targetFile);
      models.set(targetFile.id, model);
    }

    if (editor.getModel() !== model) {
      const prevId = currentModelFileIdRef.current;
      if (prevId && prevId !== targetFile.id) {
        const prevState = editor.saveViewState();
        if (prevState) viewStatesRef.current.set(prevId, prevState);
      }
      editor.setModel(model);
      currentModelFileIdRef.current = targetFile.id;
    }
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
