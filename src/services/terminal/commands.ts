import { APP_VERSION, PREVIEW_SIZE_LIMITS } from '@/constants/presets';
import { LANGUAGE_LABEL } from '@/services/project/project-types';
import { orderedProjectFiles } from '@/services/project/virtual-filesystem';
import type { Problem, ProjectWorkspace, SaveStatus, TerminalEntryKind, ThemeName } from '@/types';

export interface TerminalContext {
  workspace: ProjectWorkspace;
  previewOpen: boolean;
  saveStatus: SaveStatus;
  theme: ThemeName;
  width: number;
  height: number;
  problems: Problem[];
  logs: number;
  setTheme: (theme: ThemeName) => void;
  setSize: (width: number, height: number) => void;
  reload: () => void;
  openPanel: (tab: 'console' | 'problems' | 'terminal') => void;
}

export interface TerminalLine {
  kind: TerminalEntryKind;
  text: string;
}

export interface TerminalResult {
  lines: TerminalLine[];
  clear?: boolean;
}

const HELP_LINES = [
  'Available commands',
  '  help              List commands',
  '  clear             Clear the terminal',
  '  run               Reload the preview',
  '  status            Show runtime and workspace status',
  '  files             List project files and sizes',
  '  problems          Count problems and show the panel',
  '  logs              Show console entry count',
  '  size <w> <h>      Set preview dimensions',
  '  theme dark|light  Switch the interface theme',
  '  echo <text>       Print text',
  '  version           Show the application version',
  '  date              Show the local date and time',
];

function linesOf(...texts: string[]): TerminalLine[] {
  return texts.map((text) => ({ kind: 'output', text }));
}

export function executeTerminalCommand(raw: string, context: TerminalContext): TerminalResult {
  const input = raw.trim();
  if (!input) return { lines: [] };

  const [commandRaw, ...args] = input.split(/\s+/);
  const command = commandRaw.toLowerCase();

  switch (command) {
    case 'help':
      return { lines: HELP_LINES.map((text) => ({ kind: 'system', text })) };
    case 'clear':
      return { lines: [], clear: true };
    case 'run':
    case 'reload': {
      context.reload();
      return { lines: [{ kind: 'output', text: 'Preview reloaded.' }] };
    }
    case 'status': {
      const { workspace } = context;
      const fileCount = workspace.fileOrder.length;
      const activeFile = workspace.activeFileId ? workspace.files[workspace.activeFileId] : null;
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
          `Console entries: ${context.logs}`,
          `Problems: ${errors} error${errors === 1 ? '' : 's'}, ${warnings} warning${warnings === 1 ? '' : 's'}`,
        ),
      };
    }
    case 'files': {
      const files = orderedProjectFiles(context.workspace);
      if (files.length === 0) {
        return { lines: linesOf('Workspace has no files.') };
      }
      const encoder = new TextEncoder();
      return {
        lines: files.map((file) => {
          const bytes = encoder.encode(file.content).length;
          const tags: string[] = [];
          if (file.id === context.workspace.activeFileId) tags.push('active');
          if (file.id === context.workspace.entryFileId) tags.push('entry');
          const tagSuffix = tags.length > 0 ? ` [${tags.join(', ')}]` : '';
          return {
            kind: 'output',
            text: `${file.path}  (${LANGUAGE_LABEL[file.language]}, ${bytes.toLocaleString()} B)${tagSuffix}`,
          };
        }),
      };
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
    case 'logs':
      context.openPanel('console');
      return {
        lines: linesOf(`${context.logs} console entr${context.logs === 1 ? 'y' : 'ies'} captured.`),
      };
    case 'size': {
      const width = Number(args[0]);
      const height = Number(args[1]);
      if (!Number.isFinite(width) || !Number.isFinite(height)) {
        return { lines: [{ kind: 'error', text: 'Usage: size <width> <height>' }] };
      }
      if (
        width < PREVIEW_SIZE_LIMITS.minWidth ||
        width > PREVIEW_SIZE_LIMITS.maxWidth ||
        height < PREVIEW_SIZE_LIMITS.minHeight ||
        height > PREVIEW_SIZE_LIMITS.maxHeight
      ) {
        return {
          lines: [
            {
              kind: 'error',
              text: `Size must be within ${PREVIEW_SIZE_LIMITS.minWidth}–${PREVIEW_SIZE_LIMITS.maxWidth} × ${PREVIEW_SIZE_LIMITS.minHeight}–${PREVIEW_SIZE_LIMITS.maxHeight}.`,
            },
          ],
        };
      }
      context.setSize(Math.round(width), Math.round(height));
      return { lines: linesOf(`Viewport set to ${Math.round(width)} × ${Math.round(height)}.`) };
    }
    case 'theme': {
      const value = (args[0] ?? '').toLowerCase();
      if (value !== 'dark' && value !== 'light') {
        return { lines: [{ kind: 'error', text: 'Usage: theme dark|light' }] };
      }
      context.setTheme(value);
      return { lines: linesOf(`Theme set to ${value}.`) };
    }
    case 'echo':
      return { lines: linesOf(args.join(' ')) };
    case 'version':
      return { lines: linesOf(`Code Compiler ${APP_VERSION}`) };
    case 'date':
      return { lines: linesOf(new Date().toLocaleString()) };
    default:
      return {
        lines: [{ kind: 'error', text: `Unknown command: ${commandRaw}. Type "help" for a list.` }],
      };
  }
}
