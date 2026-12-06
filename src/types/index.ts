export type ThemeName = 'dark' | 'light';

export type ProjectLanguage = 'html' | 'css' | 'javascript' | 'json' | 'markdown';

export interface ProjectFile {
  id: string;
  name: string;
  path: string;
  language: ProjectLanguage;
  content: string;
  revision: number;
  createdAt: number;
  updatedAt: number;
}

export interface ProjectWorkspace {
  id: string;
  schemaVersion: number;
  files: Record<string, ProjectFile>;
  fileOrder: string[];
  activeFileId: string | null;
  entryFileId: string | null;
  activeWebsitePageId: string | null;
  updatedAt: number;
}

/**
 * Derived preview inputs. The workspace is the source of truth; this shape is
 * produced by the preview adapter so the sandbox runtime stays single-page.
 */
export interface SourceFiles {
  html: string;
  css: string;
  js: string;
}

export interface WorkspaceRecord {
  id: string;
  files: ProjectFile[];
  fileOrder: string[];
  activeFileId: string | null;
  entryFileId: string | null;
  activeWebsitePageId?: string | null;
  updatedAt: number;
  schemaVersion: number;
  /** Legacy v1 fields, read only during migration. */
  html?: string;
  css?: string;
  js?: string;
}

export type SaveStatus = 'loading' | 'saved' | 'saving' | 'error' | 'unavailable' | 'idle';

export type ProblemSeverity = 'error' | 'warning' | 'info';

export type ProblemOrigin =
  | 'language'
  | 'runtime'
  | 'resource'
  | 'application';

export interface Problem {
  id: string;
  severity: ProblemSeverity;
  origin: ProblemOrigin;
  sourceLabel: string;
  file: string | null;
  line?: number;
  column?: number;
  message: string;
  detail?: string;
  approximateLocation?: boolean;
}

export type LogLevel = 'log' | 'info' | 'warn' | 'error' | 'debug' | 'system';

export interface LogArgument {
  text: string;
  detail?: string;
}

export interface LogEntry {
  id: string;
  level: LogLevel;
  args: LogArgument[];
  timestamp: number;
  origin: 'user' | 'system';
  stack?: string;
}

export type PreviewStatus = 'starting' | 'live' | 'updating' | 'paused' | 'error';

export type DeviceKind = 'desktop' | 'tablet' | 'mobile' | 'custom';

export interface PreviewPreset {
  id: string;
  label: string;
  kind: DeviceKind;
  width: number;
  height: number;
}

export interface PreviewSize {
  width: number;
  height: number;
}

export type PanelTab = 'console' | 'problems' | 'terminal';

export type TerminalEntryKind = 'command' | 'output' | 'error' | 'system';

export interface TerminalEntry {
  id: string;
  kind: TerminalEntryKind;
  text: string;
}

export type NotificationKind = 'info' | 'success' | 'warning' | 'error';

export interface Notification {
  id: string;
  kind: NotificationKind;
  message: string;
}

export interface EditorPosition {
  line: number;
  column: number;
}

export interface NavigationRequest {
  file: string;
  line: number;
  column: number;
  nonce: number;
}

export interface ImportCandidate {
  path: string;
  name: string;
  content: string;
  language: ProjectLanguage;
  size?: number;
  origin?: 'file' | 'folder' | 'zip';
}

export interface ImportResult {
  files: ImportCandidate[];
  suggestedEntry: string | null;
  warnings: string[];
  ignoredCount: number;
  archiveName: string;
}

export type ImportMode = 'merge' | 'replace';

export type ImportConflict = 'skip' | 'overwrite' | 'rename';

export interface ImportApplyOptions {
  mode: ImportMode;
  conflict: ImportConflict;
  conflictDecisions?: Record<string, ImportConflict>;
  entryPath?: string | null;
}

export interface ImportApplyResult {
  added: number;
  updated: number;
  skipped: number;
  renamed: number;
}
