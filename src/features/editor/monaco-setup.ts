import * as monaco from 'monaco-editor';
import type { Environment } from 'monaco-editor';
import editorWorker from 'monaco-editor/esm/vs/editor/editor.worker?worker';

declare global {
  interface Window {
    MonacoEnvironment?: Environment;
  }
}

let configured = false;

export function configureMonaco(): void {
  if (configured) return;
  configured = true;

  window.MonacoEnvironment = {
    // Language workers are fetched on first use instead of bundled into the
    // initial load. ts.worker alone is ~5.9 MB, so this keeps startup light.
    async getWorker(_moduleId, label) {
      if (label === 'json') {
        const { default: JsonWorker } = await import(
          'monaco-editor/esm/vs/language/json/json.worker?worker'
        );
        return new JsonWorker();
      }
      if (label === 'html' || label === 'handlebars' || label === 'razor') {
        const { default: HtmlWorker } = await import(
          'monaco-editor/esm/vs/language/html/html.worker?worker'
        );
        return new HtmlWorker();
      }
      if (label === 'css' || label === 'scss' || label === 'less') {
        const { default: CssWorker } = await import(
          'monaco-editor/esm/vs/language/css/css.worker?worker'
        );
        return new CssWorker();
      }
      if (label === 'typescript' || label === 'javascript') {
        const { default: TsWorker } = await import(
          'monaco-editor/esm/vs/language/typescript/ts.worker?worker'
        );
        return new TsWorker();
      }
      return new editorWorker();
    },
  };

  monaco.languages.typescript.javascriptDefaults.setDiagnosticsOptions({
    noSemanticValidation: false,
    noSyntaxValidation: false,
    diagnosticCodesToIgnore: [1108, 1375, 1378],
  });
  monaco.languages.typescript.javascriptDefaults.setCompilerOptions({
    target: monaco.languages.typescript.ScriptTarget.ES2020,
    allowNonTsExtensions: true,
    checkJs: false,
    strict: false,
  });
  monaco.languages.css.cssDefaults.setOptions({
    validate: true,
  });
  monaco.languages.json.jsonDefaults.setDiagnosticsOptions({
    validate: true,
    allowComments: false,
    trailingCommas: 'error',
  });

  defineThemes();
}

export const MONACO_THEME = { dark: 'cc-dark', light: 'cc-light' } as const;

function defineThemes(): void {
  monaco.editor.defineTheme('cc-dark', {
    base: 'vs-dark',
    inherit: true,
    rules: [
      { token: 'comment', foreground: '7c7f81', fontStyle: 'italic' },
      { token: 'keyword', foreground: 'c586c0' },
      { token: 'string', foreground: 'a3bd8f' },
      { token: 'number', foreground: 'd9c473' },
      { token: 'tag', foreground: 'd89270' },
      { token: 'attribute.name', foreground: '85a8d4' },
      { token: 'attribute.value', foreground: 'a3bd8f' },
      { token: 'delimiter', foreground: 'c5c5c5' },
      { token: 'type', foreground: '84c7c7' },
      { token: 'variable', foreground: 'b9c7d6' },
      { token: 'function', foreground: 'dcdcae' },
    ],
    colors: {
      'editor.background': '#18191a',
      'editor.foreground': '#d5d5d5',
      'editorLineNumber.foreground': '#5d5f60',
      'editorLineNumber.activeForeground': '#a5a5a5',
      'editor.selectionBackground': '#2a3038',
      'editor.inactiveSelectionBackground': '#252a30',
      'editor.lineHighlightBackground': '#1f2021',
      'editorCursor.foreground': '#d5d5d5',
      'editorIndentGuide.background1': '#2a2b2c',
      'editorIndentGuide.activeBackground1': '#454647',
      'editorWhitespace.foreground': '#38393a',
      'editorBracketMatch.background': '#2a3038',
      'editorBracketMatch.border': '#4a5563',
      'editorWidget.background': '#202122',
      'editorWidget.border': '#38393a',
      'editorSuggestWidget.background': '#202122',
      'editorSuggestWidget.border': '#38393a',
      'editorSuggestWidget.selectedBackground': '#2f3031',
      'editorHoverWidget.background': '#202122',
      'editorHoverWidget.border': '#38393a',
      'editorGutter.background': '#18191a',
      'editorError.foreground': '#d87979',
      'editorWarning.foreground': '#d9c473',
      'editorInfo.foreground': '#83a8d5',
      'editorOverviewRuler.border': '#38393a',
      'scrollbarSlider.background': '#38393a99',
      'scrollbarSlider.hoverBackground': '#454647aa',
      'scrollbarSlider.activeBackground': '#5b5c5daa',
      'editor.findMatchBackground': '#3a4350',
      'editor.findMatchHighlightBackground': '#2f3742',
    },
  });

  monaco.editor.defineTheme('cc-light', {
    base: 'vs',
    inherit: true,
    rules: [
      { token: 'comment', foreground: '7a7a7a', fontStyle: 'italic' },
      { token: 'keyword', foreground: '8a3f86' },
      { token: 'string', foreground: '3f6b2f' },
      { token: 'number', foreground: '7c6412' },
      { token: 'tag', foreground: 'a8542c' },
      { token: 'attribute.name', foreground: '2f6599' },
      { token: 'attribute.value', foreground: '3f6b2f' },
      { token: 'type', foreground: '1f6f6f' },
      { token: 'variable', foreground: '2b4c6f' },
      { token: 'function', foreground: '5b5b1f' },
    ],
    colors: {
      'editor.background': '#ffffff',
      'editor.foreground': '#252525',
      'editorLineNumber.foreground': '#adadad',
      'editorLineNumber.activeForeground': '#555555',
      'editor.selectionBackground': '#dbe7f4',
      'editor.inactiveSelectionBackground': '#e9f0f8',
      'editor.lineHighlightBackground': '#f7f7f7',
      'editorCursor.foreground': '#252525',
      'editorIndentGuide.background1': '#ececec',
      'editorIndentGuide.activeBackground1': '#c6c6c6',
      'editorWhitespace.foreground': '#dcdcdc',
      'editorWidget.background': '#f5f5f5',
      'editorWidget.border': '#dcdcdc',
      'editorSuggestWidget.background': '#ffffff',
      'editorSuggestWidget.border': '#dcdcdc',
      'editorSuggestWidget.selectedBackground': '#e8e8e8',
      'editorHoverWidget.background': '#ffffff',
      'editorHoverWidget.border': '#dcdcdc',
      'editorGutter.background': '#ffffff',
      'scrollbarSlider.background': '#c6c6c680',
      'scrollbarSlider.hoverBackground': '#a8a8a899',
      'scrollbarSlider.activeBackground': '#8f8f8faa',
    },
  });
}

export { monaco };
