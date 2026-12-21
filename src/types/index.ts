export type ThemeName = 'dark' | 'light';

export type ProjectLanguage =
  | 'html'
  | 'css'
  | 'javascript'
  | 'jsx'
  | 'typescript'
  | 'tsx'
  | 'json'
  | 'markdown';

/** Languages that execute as script in the preview (after optional transpilation). */
export const SCRIPT_LANGUAGES: readonly ProjectLanguage[] = [
  'javascript',
  'jsx',
  'typescript',
  'tsx',
];

export function isScriptLanguage(language: ProjectLanguage): boolean {
  return SCRIPT_LANGUAGES.includes(language);
}

export type AssetCategory = 'image' | 'svg' | 'font' | 'video' | 'audio';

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

export interface ProjectAssetMeta {
  id: string;
  projectId: string;
  name: string;
  path: string;
  category: AssetCategory;
  mimeType: string;
  byteSize: number;
  revision: number;
  createdAt: number;
  updatedAt: number;
}

export interface ProjectAssetRecord extends ProjectAssetMeta {
  blob: Blob;
}

export interface ProjectRecord {
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
  lastOpenedAt: number;
  fileCount: number;
  assetCount: number;
  estimatedByteSize: number;
  schemaVersion: number;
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
 * Derived preview inputs for legacy compatibility and single-file diffing.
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

export type StorageErrorKind = 'quota' | 'security' | 'version' | 'unavailable' | 'unknown';

export interface StorageEstimateInfo {
  supported: boolean;
  usage: number | null;
  quota: number | null;
  persisted: boolean | null;
}

export type ProblemSeverity = 'error' | 'warning' | 'info';

export type ProblemOrigin =
  | 'language'
  | 'runtime'
  | 'resource'
  | 'application';

export type ProblemSourceCategory =
  | 'project-runtime'
  | 'project-resource'
  | 'markdown-resource'
  | 'browser-extension'
  | 'sandbox-compatibility'
  | 'runtime-internal'
  | 'external-library'
  | 'unknown';

export interface Problem {
  id: string;
  severity: ProblemSeverity;
  origin: ProblemOrigin;
  sourceCategory?: ProblemSourceCategory;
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
  repeatCount?: number;
}

export type PreviewMode = 'website' | 'markdown';

export type PreviewStatus =
  | 'starting'
  | 'live'
  | 'updating'
  | 'paused'
  | 'error'
  | 'warning'
  | 'missing-page';

export type PreviewViewportMode = 'fixed' | 'fill';

export interface VirtualNavigationEntry {
  fileId: string | null;
  path: string;
  query: string;
  hash: string;
  missingRequestedPath?: string;
  fromPath?: string;
}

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

export interface ImportAssetCandidate {
  path: string;
  name: string;
  category: AssetCategory;
  mimeType: string;
  byteSize: number;
  blob: Blob;
  origin?: 'file' | 'folder' | 'zip';
}

export interface ImportResult {
  files: ImportCandidate[];
  assets: ImportAssetCandidate[];
  suggestedEntry: string | null;
  warnings: string[];
  ignoredCount: number;
  archiveName: string;
  proposedProjectName: string;
}

export type ImportMode = 'merge' | 'replace' | 'new-project';

export type ImportConflict = 'skip' | 'overwrite' | 'rename';

export interface ImportApplyOptions {
  mode: ImportMode;
  conflict: ImportConflict;
  conflictDecisions?: Record<string, ImportConflict>;
  entryPath?: string | null;
  projectName?: string;
}

export interface ImportApplyResult {
  added: number;
  updated: number;
  skipped: number;
  renamed: number;
}
