import { APP_VERSION, PREVIEW_PRESETS, PREVIEW_SIZE_LIMITS } from '@/constants/presets';
import { LANGUAGE_LABEL } from '@/services/project/project-types';
import { orderedProjectFiles } from '@/services/project/virtual-filesystem';
import type { EditorFontFamily } from '@/features/settings/preferences';
import type {
  PanelTab,
  PreviewPreset,
  Problem,
  ProjectWorkspace,
  SaveStatus,
  TerminalEntryKind,
  ThemeName,
} from '@/types';

export interface TerminalContext {
  workspace: ProjectWorkspace;
  previewOpen: boolean;
  saveStatus: SaveStatus;
  theme: ThemeName;
  width: number;
  height: number;
  problems: Problem[];
  logs: number;
  fontSize: number;
  fontFamily: EditorFontFamily;
  tabSize: number;
  wordWrap: boolean;
  lineNumbers: boolean;
  panelOpen: boolean;
  panelTab: PanelTab;
  previewPresetId: string;
  history: string[];
  setTheme: (theme: ThemeName) => void;
  setSize: (width: number, height: number) => void;
  reload: () => void;
  openPanel: (tab: 'console' | 'problems' | 'terminal') => void;
  setPanelOpen: (open: boolean) => void;
  setPreviewOpen: (open: boolean) => void;
  setPanelTab: (tab: PanelTab) => void;
  setPreviewPreset: (preset: PreviewPreset) => void;
  setFontSize: (size: number) => void;
  setFontFamily: (family: EditorFontFamily) => void;
  setTabSize: (size: number) => void;
  setWordWrap: (wrap: boolean) => void;
  setLineNumbers: (show: boolean) => void;
  clearLogs: () => void;
  openFile: (fileId: string) => void;
  createFile: (path: string) => string;
  duplicateFile: (fileId: string, targetPath?: string) => string | null;
  deleteFile: (fileId: string) => boolean;
  renameFile: (fileId: string, path: string) => string;
  setEntryFile: (fileId: string) => boolean;
  saveNow: () => Promise<boolean>;
  gotoLine: (fileId: string, line: number, column?: number) => void;
  /** Runs Prettier on a file and returns the terminal lines to print. */
  formatActiveFile?: (fileId: string) => Promise<TerminalLine[]>;
}

export interface TerminalLine {
  kind: TerminalEntryKind;
  text: string;
}

export interface TerminalResult {
  lines: TerminalLine[];
  clear?: boolean;
  /** Optional async follow-up; the panel prints its lines when it resolves. */
  run?: () => Promise<TerminalLine[]>;
}

const HELP_LINES = [
  'Available commands',
  '  help                     List commands',
  '  clear                    Clear the terminal',
  '  run                      Reload the preview',
  '  status                   Show runtime and workspace status',
  '  files                    List project files and sizes',
  '  open <path|#>            Open a file by path or number',
  '  new <path>               Create a file (e.g. new pages/about.html)',
  '  touch <path>             Create an empty file if it does not exist',
  '  rm <path>                Delete a file (undo with Ctrl+Z toast)',
  '  mv <path> <new path>     Rename or move a file',
  '  duplicate [path]         Duplicate the active file',
  '  entry [path]             Show or set the entry page',
  '  save                     Save the project now',
  '  goto <line> [col]        Go to a line in the active file',
  '  find <text>              Search all files for text',
  '  search <text>            Search all files (up to 60 matches)',
  '  format                   Format the active file with Prettier',
  '  cat <path>               Print a file (first 200 lines)',
  '  wc [path]                Line/word/byte counts',
  '  problems                 Count problems and show the panel',
  '  logs                     Show console entry count',
  '  clearlogs                Clear preview console logs',
  '  panel [console|problems|terminal|off]',
  '  preview on|off|toggle     Toggle the preview pane',
  '  preset <name|list>       Preview size preset (desktop, tablet, mobile...)',
  '  size <w> <h>             Set preview dimensions',
  '  theme dark|light         Switch the interface theme',
  '  font <size>              Set editor font size (10-24)',
  '  fontfamily <name>        jetbrains | cascadia | consolas | monospace',
  '  tabsize <2|4|8>          Set tab size',
  '  wrap on|off              Toggle word wrap',
  '  numbers on|off           Toggle line numbers',
  '  echo <text>              Print text',
  '  history                  Show command history',
  '  shortcuts                List keyboard shortcuts',
  '  version                  Show the application version',
  '  date                     Show the local date and time',
];

const SHORTCUT_LINES = [
  'Keyboard shortcuts (Ctrl on Windows/Linux, Cmd on macOS)',
  '  Ctrl+S            Save project',
  '  Ctrl+Enter        Reload preview',
  '  Ctrl+`            Toggle developer panel',
  '  Ctrl+J            Toggle developer panel',
  '  Ctrl+B            Toggle preview pane',
  '  Ctrl+,            Open settings',
  '  Ctrl+1-9          Switch to file 1-9',
  '  Ctrl+Tab          Next file',
  '  Ctrl+Shift+Tab    Previous file',
  '  Ctrl+D            Select next match (editor)',
  '  Ctrl+Shift+L      Select all matches (editor)',
  '  Ctrl+Shift+K      Delete line (editor)',
  '  Ctrl+Alt+G        Go to line (editor)',
  '  Ctrl+F / Ctrl+H   Find / replace (editor)',
  '  Ctrl+Shift+F      Search in project',
  '  Ctrl+P            Quick open a file',
  '  Shift+Alt+F       Format document (editor)',
  '  Ctrl+Shift+P      Command palette',
  '  Ctrl+L            Clear terminal (when focused)',
  '  Esc               Close dialog, menu, or fullscreen preview',
];

function linesOf(...texts: string[]): TerminalLine[] {
  return texts.map((text) => ({ kind: 'output', text }));
}

function errorLine(text: string): TerminalLine {
  return { kind: 'error', text };
}

function findFileByRef(
  workspace: ProjectWorkspace,
  ref: string,
): { id: string; path: string } | null {
  const files = orderedProjectFiles(workspace);
  const byNumber = Number(ref);
  if (Number.isInteger(byNumber) && byNumber >= 1 && byNumber <= files.length) {
    const file = files[byNumber - 1];
    return file ? { id: file.id, path: file.path } : null;
  }
  const needle = ref.toLowerCase();
  const exact = files.find((file) => file.path.toLowerCase() === needle);
  if (exact) return { id: exact.id, path: exact.path };
  const suffix = files.find((file) => file.path.toLowerCase().endsWith(`/${needle}`));
  if (suffix) return { id: suffix.id, path: suffix.path };
  const partial = files.find((file) => file.path.toLowerCase().includes(needle));
  return partial ? { id: partial.id, path: partial.path } : null;
}

function parseToggle(args: string[], fallback: boolean): boolean | null {
  const value = (args[0] ?? '').toLowerCase();
  if (value === 'on' || value === 'true' || value === 'yes' || value === '1') return true;
  if (value === 'off' || value === 'false' || value === 'no' || value === '0') return false;
  if (value === 'toggle' || value === '') return !fallback;
  return null;
}

function countWords(text: string): number {
  const trimmed = text.trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}

export function executeTerminalCommand(raw: string, context: TerminalContext): TerminalResult {
  const input = raw.trim();
  if (!input) return { lines: [] };

  const [commandRaw, ...args] = input.split(/\s+/);
  const command = commandRaw.toLowerCase();
  const { workspace } = context;
  const files = orderedProjectFiles(workspace);
  const activeFile = workspace.activeFileId ? workspace.files[workspace.activeFileId] : null;

  switch (command) {
    case 'help':
      return { lines: HELP_LINES.map((text) => ({ kind: 'system', text })) };
    case 'shortcuts':
      return { lines: SHORTCUT_LINES.map((text) => ({ kind: 'system', text })) };
    case 'clear':
      return { lines: [], clear: true };
    case 'run':
    case 'reload': {
      context.reload();
      return { lines: [{ kind: 'output', text: 'Preview reloaded.' }] };
    }
    case 'save': {
      void context.saveNow().then((ok) => {
        // The terminal is synchronous; the save result lands in the status bar.
        void ok;
      });
      return { lines: linesOf('Saving project...') };
    }
    case 'status': {
      const fileCount = workspace.fileOrder.length;
      const entryFile = workspace.entryFileId ? workspace.files[workspace.entryFileId] : null;
      const websitePage = workspace.activeWebsitePageId
        ? workspace.files[workspace.activeWebsitePageId]
        : null;
      const errors = context.problems.filter((item) => item.severity === 'error').length;
      const warnings = context.problems.filter((item) => item.severity === 'warning').length;
      return {
        lines: linesOf(
          `Files: ${fileCount}`,
          `Active file: ${activeFile ? activeFile.path : 'none'}`,
          `Entry page: ${entryFile ? entryFile.path : 'none'}`,
          `Active website page: ${websitePage ? websitePage.path : 'none'}`,
          `Preview: ${context.previewOpen ? 'visible' : 'hidden'} (${context.width} × ${context.height})`,
          `Save status: ${context.saveStatus}`,
          `Theme: ${context.theme}`,
          `Font: ${context.fontFamily} ${context.fontSize}px · tab ${context.tabSize} · wrap ${context.wordWrap ? 'on' : 'off'} · numbers ${context.lineNumbers ? 'on' : 'off'}`,
          `Panel: ${context.panelOpen ? context.panelTab : 'closed'}`,
          `Console entries: ${context.logs}`,
          `Problems: ${errors} error${errors === 1 ? '' : 's'}, ${warnings} warning${warnings === 1 ? '' : 's'}`,
        ),
      };
    }
    case 'files': {
      if (files.length === 0) {
        return { lines: linesOf('Workspace has no files.') };
      }
      const encoder = new TextEncoder();
      return {
        lines: files.map((file, index) => {
          const bytes = encoder.encode(file.content).length;
          const tags: string[] = [];
          if (file.id === workspace.activeFileId) tags.push('active');
          if (file.id === workspace.entryFileId) tags.push('entry');
          const tagSuffix = tags.length > 0 ? ` [${tags.join(', ')}]` : '';
          return {
            kind: 'output',
            text: `${index + 1}. ${file.path}  (${LANGUAGE_LABEL[file.language]}, ${bytes.toLocaleString()} B)${tagSuffix}`,
          };
        }),
      };
    }
    case 'open': {
      const ref = args.join(' ');
      if (!ref) return { lines: [errorLine('Usage: open <path|number>')] };
      const target = findFileByRef(workspace, ref);
      if (!target) return { lines: [errorLine(`No file matches "${ref}".`)] };
      context.openFile(target.id);
      return { lines: linesOf(`Opened ${target.path}.`) };
    }
    case 'new': {
      const path = args.join(' ');
      if (!path) return { lines: [errorLine('Usage: new <path> (e.g. new pages/about.html)')] };
      try {
        const createdPath = context.createFile(path);
        return { lines: linesOf(`Created ${createdPath}.`) };
      } catch (error) {
        return {
          lines: [errorLine(error instanceof Error ? error.message : 'Could not create that file.')],
        };
      }
    }
    case 'duplicate':
    case 'cp': {
      const targetPath = args.join(' ') || undefined;
      if (!activeFile) return { lines: [errorLine('No active file to duplicate.')] };
      try {
        const copyPath = context.duplicateFile(activeFile.id, targetPath);
        if (!copyPath) return { lines: [errorLine('Could not duplicate the active file.')] };
        return { lines: linesOf(`Duplicated to ${copyPath}.`) };
      } catch (error) {
        return {
          lines: [errorLine(error instanceof Error ? error.message : 'Could not duplicate that file.')],
        };
      }
    }
    case 'touch': {
      const path = args.join(' ');
      if (!path) return { lines: [errorLine('Usage: touch <path> (e.g. touch pages/about.html)')] };
      const existing = findFileByRef(workspace, path);
      if (existing) return { lines: linesOf(`${existing.path} already exists.`) };
      try {
        const createdPath = context.createFile(path);
        return { lines: linesOf(`Created ${createdPath}.`) };
      } catch (error) {
        return {
          lines: [errorLine(error instanceof Error ? error.message : 'Could not create that file.')],
        };
      }
    }
    case 'rm':
    case 'del':
    case 'delete': {
      const ref = args.join(' ');
      if (!ref) return { lines: [errorLine('Usage: rm <path>')] };
      const target = findFileByRef(workspace, ref);
      if (!target) return { lines: [errorLine(`No file matches "${ref}".`)] };
      if (files.length <= 1) {
        return { lines: [errorLine('Cannot delete the last file in the project.')] };
      }
      const ok = context.deleteFile(target.id);
      if (!ok) return { lines: [errorLine(`Could not delete ${target.path}.`)] };
      return { lines: linesOf(`Deleted ${target.path}.`) };
    }
    case 'mv':
    case 'rename': {
      const targetPath = args[args.length - 1];
      const sourceRef = args.slice(0, -1).join(' ');
      if (!sourceRef || !targetPath || args.length < 2) {
        return { lines: [errorLine('Usage: mv <path> <new path>')] };
      }
      const target = findFileByRef(workspace, sourceRef);
      if (!target) return { lines: [errorLine(`No file matches "${sourceRef}".`)] };
      try {
        const renamed = context.renameFile(target.id, targetPath);
        return { lines: linesOf(`Renamed ${target.path} to ${renamed}.`) };
      } catch (error) {
        return {
          lines: [errorLine(error instanceof Error ? error.message : 'Could not rename that file.')],
        };
      }
    }
    case 'entry': {
      const entryFile = workspace.entryFileId ? workspace.files[workspace.entryFileId] : null;
      if (args.length === 0) {
        return { lines: linesOf(entryFile ? `Entry page: ${entryFile.path}` : 'No entry page set.') };
      }
      const target = findFileByRef(workspace, args.join(' '));
      if (!target) return { lines: [errorLine(`No file matches "${args.join(' ')}".`)] };
      const ok = context.setEntryFile(target.id);
      return {
        lines: ok
          ? linesOf(`Entry page set to ${target.path}.`)
          : [errorLine(`${target.path} cannot be the entry page.`)],
      };
    }
    case 'goto': {
      if (!activeFile) return { lines: [errorLine('No active file.')] };
      const line = Number(args[0]);
      const column = args[1] !== undefined ? Number(args[1]) : 1;
      if (!Number.isFinite(line) || line < 1) {
        return { lines: [errorLine('Usage: goto <line> [column]')] };
      }
      context.gotoLine(activeFile.id, Math.round(line), Number.isFinite(column) ? Math.round(column) : 1);
      return { lines: linesOf(`Went to ${activeFile.path}:${Math.round(line)}.`) };
    }
    case 'find':
    case 'grep': {
      const needle = args.join(' ');
      if (!needle) return { lines: [errorLine('Usage: find <text>')] };
      const lower = needle.toLowerCase();
      const hits: TerminalLine[] = [];
      for (const file of files) {
        const fileLines = file.content.split('\n');
        fileLines.forEach((text, index) => {
          if (hits.length >= 40) return;
          if (text.toLowerCase().includes(lower)) {
            hits.push({
              kind: 'output',
              text: `${file.path}:${index + 1}: ${text.trim().slice(0, 160)}`,
            });
          }
        });
        if (hits.length >= 40) break;
      }
      if (hits.length === 0) return { lines: linesOf(`No matches for "${needle}".`) };
      const suffix = hits.length >= 40 ? ' (showing first 40)' : '';
      return { lines: [...hits, { kind: 'system' as const, text: `${hits.length} match${hits.length === 1 ? '' : 'es'}${suffix}.` }] };
    }
    case 'cat': {
      const ref = args.join(' ');
      if (!ref) return { lines: [errorLine('Usage: cat <path>')] };
      const target = findFileByRef(workspace, ref);
      if (!target) return { lines: [errorLine(`No file matches "${ref}".`)] };
      const file = workspace.files[target.id];
      if (!file) return { lines: [errorLine(`No file matches "${ref}".`)] };
      const fileLines = file.content.split('\n');
      const shown: TerminalLine[] = fileLines
        .slice(0, 200)
        .map((text) => ({ kind: 'output', text }));
      if (fileLines.length > 200) {
        shown.push({ kind: 'system', text: `... ${fileLines.length - 200} more lines (open the file to see all).` });
      }
      return { lines: shown.length > 0 ? shown : linesOf('(empty file)') };
    }
    case 'wc': {
      const encoder = new TextEncoder();
      const targets =
        args.length > 0
          ? (() => {
              const target = findFileByRef(workspace, args.join(' '));
              return target ? [workspace.files[target.id]].filter(Boolean) : [];
            })()
          : files;
      if (args.length > 0 && targets.length === 0) {
        return { lines: [errorLine(`No file matches "${args.join(' ')}".`)] };
      }
      if (targets.length === 0) return { lines: linesOf('Workspace has no files.') };
      let totalLines = 0;
      let totalWords = 0;
      let totalBytes = 0;
      const lines: TerminalLine[] = targets.map((file) => {
        const lineCount = file.content ? file.content.split('\n').length : 0;
        const wordCount = countWords(file.content);
        const bytes = encoder.encode(file.content).length;
        totalLines += lineCount;
        totalWords += wordCount;
        totalBytes += bytes;
        return {
          kind: 'output',
          text: `${file.path}: ${lineCount} lines, ${wordCount} words, ${bytes.toLocaleString()} B`,
        };
      });
      if (targets.length > 1) {
        lines.push({
          kind: 'system',
          text: `Total: ${totalLines} lines, ${totalWords} words, ${totalBytes.toLocaleString()} B`,
        });
      }
      return { lines };
    }
    case 'problems': {
      context.openPanel('problems');
      if (context.problems.length === 0) return { lines: linesOf('No problems detected.') };
      return {
        lines: context.problems.slice(0, 20).map((problem) => {
          const filePath = problem.file
            ? context.workspace.files[problem.file]?.path ?? problem.file
            : 'preview';
          return {
            kind: problem.severity === 'error' ? 'error' : 'output',
            text: `[${problem.severity}] ${filePath}:${problem.line ?? '-'} ${problem.message}`,
          };
        }),
      };
    }
    case 'logs': {
      context.openPanel('console');
      return {
        lines: linesOf(`${context.logs} console entr${context.logs === 1 ? 'y' : 'ies'} captured.`),
      };
    }
    case 'clearlogs': {
      context.clearLogs();
      return { lines: linesOf('Console logs cleared.') };
    }
    case 'panel': {
      const value = (args[0] ?? '').toLowerCase();
      if (value === 'off' || value === 'close' || value === 'hide') {
        context.setPanelOpen(false);
        return { lines: linesOf('Panel closed.') };
      }
      if (value === 'console' || value === 'problems' || value === 'terminal') {
        context.setPanelTab(value);
        context.setPanelOpen(true);
        return { lines: linesOf(`Panel: ${value}.`) };
      }
      if (value === '' || value === 'toggle') {
        const next = !context.panelOpen;
        context.setPanelOpen(next);
        return { lines: linesOf(next ? `Panel opened (${context.panelTab}).` : 'Panel closed.') };
      }
      return { lines: [errorLine('Usage: panel [console|problems|terminal|off]')] };
    }
    case 'preview': {
      const next = parseToggle(args, context.previewOpen);
      if (next === null) return { lines: [errorLine('Usage: preview on|off|toggle')] };
      context.setPreviewOpen(next);
      return { lines: linesOf(`Preview ${next ? 'shown' : 'hidden'}.`) };
    }
    case 'preset': {
      const value = (args[0] ?? '').toLowerCase();
      if (value === 'list' || value === '') {
        return {
          lines: [
            ...PREVIEW_PRESETS.map(
              (preset) => ({ kind: 'output' as const, text: `  ${preset.id.padEnd(14)} ${preset.label}` }),
            ),
            { kind: 'system' as const, text: 'Usage: preset <id|desktop|tablet|mobile>' },
          ],
        };
      }
      const byId = PREVIEW_PRESETS.find((preset) => preset.id === value);
      const byKind = PREVIEW_PRESETS.find((preset) => preset.kind === value);
      const preset = byId ?? byKind;
      if (!preset) return { lines: [errorLine(`Unknown preset "${args[0]}". Type "preset list".`)] };
      context.setPreviewPreset(preset);
      return { lines: linesOf(`Preset: ${preset.label} (${preset.width} × ${preset.height}).`) };
    }
    case 'size': {
      const width = Number(args[0]);
      const height = Number(args[1]);
      if (!Number.isFinite(width) || !Number.isFinite(height)) {
        return { lines: [errorLine('Usage: size <width> <height>')] };
      }
      if (
        width < PREVIEW_SIZE_LIMITS.minWidth ||
        width > PREVIEW_SIZE_LIMITS.maxWidth ||
        height < PREVIEW_SIZE_LIMITS.minHeight ||
        height > PREVIEW_SIZE_LIMITS.maxHeight
      ) {
        return {
          lines: [
            errorLine(
              `Size must be within ${PREVIEW_SIZE_LIMITS.minWidth}–${PREVIEW_SIZE_LIMITS.maxWidth} × ${PREVIEW_SIZE_LIMITS.minHeight}–${PREVIEW_SIZE_LIMITS.maxHeight}.`,
            ),
          ],
        };
      }
      context.setSize(Math.round(width), Math.round(height));
      return { lines: linesOf(`Viewport set to ${Math.round(width)} × ${Math.round(height)}.`) };
    }
    case 'theme': {
      const value = (args[0] ?? '').toLowerCase();
      if (value !== 'dark' && value !== 'light') {
        return { lines: [errorLine('Usage: theme dark|light')] };
      }
      context.setTheme(value);
      return { lines: linesOf(`Theme set to ${value}.`) };
    }
    case 'font': {
      const size = Number(args[0]);
      if (!Number.isFinite(size) || size < 10 || size > 24) {
        return { lines: [errorLine('Usage: font <size 10-24>')] };
      }
      context.setFontSize(Math.round(size));
      return { lines: linesOf(`Font size set to ${Math.round(size)}px.`) };
    }
    case 'fontfamily': {
      const value = (args[0] ?? '').toLowerCase();
      const families: EditorFontFamily[] = ['jetbrains', 'cascadia', 'consolas', 'monospace'];
      if (!families.includes(value as EditorFontFamily)) {
        return { lines: [errorLine('Usage: fontfamily jetbrains|cascadia|consolas|monospace')] };
      }
      context.setFontFamily(value as EditorFontFamily);
      return { lines: linesOf(`Font family set to ${value}.`) };
    }
    case 'tabsize': {
      const size = Number(args[0]);
      if (![2, 4, 8].includes(Math.round(size))) {
        return { lines: [errorLine('Usage: tabsize <2|4|8>')] };
      }
      context.setTabSize(Math.round(size));
      return { lines: linesOf(`Tab size set to ${Math.round(size)}.`) };
    }
    case 'wrap': {
      const next = parseToggle(args, context.wordWrap);
      if (next === null) return { lines: [errorLine('Usage: wrap on|off')] };
      context.setWordWrap(next);
      return { lines: linesOf(`Word wrap ${next ? 'on' : 'off'}.`) };
    }
    case 'numbers': {
      const next = parseToggle(args, context.lineNumbers);
      if (next === null) return { lines: [errorLine('Usage: numbers on|off')] };
      context.setLineNumbers(next);
      return { lines: linesOf(`Line numbers ${next ? 'on' : 'off'}.`) };
    }
    case 'echo':
      return { lines: linesOf(args.join(' ')) };
    case 'history': {
      if (context.history.length === 0) return { lines: linesOf('No command history yet.') };
      return {
        lines: context.history
          .slice()
          .reverse()
          .map((item, index) => ({ kind: 'output' as const, text: `${index + 1}. ${item}` })),
      };
    }
    case 'search':
    case 'findall': {
      const needle = args.join(' ');
      if (!needle) return { lines: [errorLine('Usage: search <text>')] };
      const lower = needle.toLowerCase();
      const hits: TerminalLine[] = [];
      for (const file of files) {
        file.content.split('\n').forEach((text, index) => {
          if (hits.length >= 60) return;
          if (text.toLowerCase().includes(lower)) {
            hits.push({
              kind: 'output',
              text: `${file.path}:${index + 1}: ${text.trim().slice(0, 160)}`,
            });
          }
        });
        if (hits.length >= 60) break;
      }
      if (hits.length === 0) return { lines: linesOf(`No matches for "${needle}".`) };
      return {
        lines: [
          ...hits,
          {
            kind: 'system' as const,
            text: `${hits.length} match${hits.length === 1 ? '' : 'es'}${hits.length >= 60 ? ' (showing first 60)' : ''}.`,
          },
        ],
      };
    }
    case 'format': {
      if (!activeFile) return { lines: [errorLine('No active file to format.')] };
      const format = context.formatActiveFile;
      if (!format) {
        return {
          lines: linesOf(
            `Use Shift+Alt+F in the editor to format ${activeFile.path}.`,
            'Formatting runs Prettier in the browser and keeps your file local.',
          ),
        };
      }
      const fileId = activeFile.id;
      return {
        lines: linesOf(`Formatting ${activeFile.path}...`),
        run: () => format(fileId),
      };
    }
    case 'version':
      return { lines: linesOf(`Mafó Code ${APP_VERSION}`) };
    case 'date':
      return { lines: linesOf(new Date().toLocaleString()) };
    default:
      return {
        lines: [errorLine(`Unknown command: ${commandRaw}. Type "help" for a list.`)],
      };
  }
}
