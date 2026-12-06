export type SourceFileId = 'html' | 'css' | 'js';

export type ThemeName = 'dark' | 'light';

export interface SourceFiles {
  html: string;
  css: string;
  js: string;
}

export interface WorkspaceRecord {
  id: string;
  html: string;
  css: string;
  js: string;
  updatedAt: number;
  schemaVersion: number;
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
  file: SourceFileId | null;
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
  file: SourceFileId;
  line: number;
  column: number;
  nonce: number;
}

export interface ImportCandidate {
  path: string;
  name: string;
  content: string;
  size?: number;
  origin?: 'file' | 'folder' | 'zip';
}

export interface ImportResult {
  candidates: Record<SourceFileId, ImportCandidate[]>;
  suggested: Record<SourceFileId, string | null>;
  warnings: string[];
  ignoredCount: number;
  archiveName: string;
}

export type ImportMapping = Record<SourceFileId, string | 'keep' | 'clear'>;

export interface RuntimeMessageBase {
  instanceId: string;
  revision: number;
}
