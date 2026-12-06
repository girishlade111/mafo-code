import type { Problem, ProblemOrigin, ProblemSeverity, ProjectFile } from '@/types';
import { createId } from '@/utils/id';

export type RuntimeErrorSourceCategory =
  | 'project-runtime'
  | 'project-resource'
  | 'browser-extension'
  | 'sandbox-compatibility'
  | 'runtime-internal'
  | 'external-library'
  | 'unknown';

export interface ClassifiedRuntimeError {
  category: RuntimeErrorSourceCategory;
  severity: ProblemSeverity;
  origin: ProblemOrigin;
  sourceLabel: string;
  fileId: string | null;
  line?: number;
  column?: number;
  approximateLocation: boolean;
  message: string;
  detail: string;
  fatalToPreview: boolean;
}

const EXTENSION_URL_PATTERN =
  /(?:chrome-extension|moz-extension|safari-web-extension|safari-extension|ms-browser-extension|extension):\/\/[^\s)\]]+/i;

const HTTP_URL_PATTERN = /https?:\/\/[^\s)\]]+/i;

const SANDBOX_API_MESSAGE_PATTERN =
  /serviceWorker|allow-same-origin|IDBFactory|indexedDB|localStorage|sessionStorage|cookie|sandboxed/i;

function extractExtensionUrl(filename: string, stack: string): string | null {
  const fromFilename = EXTENSION_URL_PATTERN.exec(filename);
  if (fromFilename) return fromFilename[0];
  const fromStack = EXTENSION_URL_PATTERN.exec(stack);
  return fromStack ? fromStack[0] : null;
}

function parseExtensionLocation(
  urlWithLoc: string,
): { url: string; line?: number; column?: number } {
  const match = /^((?:chrome-extension|moz-extension|safari-web-extension|safari-extension|ms-browser-extension|extension):\/\/.+?):(\d+):(\d+)$/i.exec(
    urlWithLoc,
  );
  if (!match) return { url: urlWithLoc };
  return {
    url: match[1],
    line: Number(match[2]) || undefined,
    column: Number(match[3]) || undefined,
  };
}

function findProjectFileInLocation(
  filename: string,
  stack: string,
  files: Record<string, ProjectFile>,
): { file: ProjectFile; line?: number; column?: number; exact: boolean } | null {
  const allFiles = Object.values(files);
  if (filename) {
    const cleaned = filename.replace(/^https?:\/\/[^/]+\//i, '').replace(/^\.\//, '');
    for (const file of allFiles) {
      if (file.path === filename || file.path === cleaned) {
        return { file, exact: true };
      }
    }
  }

  if (stack) {
    // Check stack frames for sourceURL project file paths (e.g. "at fn (assets/js/main.js:12:4)")
    const sorted = [...allFiles].sort((a, b) => b.path.length - a.path.length);
    for (const rawLine of stack.split('\n')) {
      for (const file of sorted) {
        const idx = rawLine.indexOf(file.path);
        if (idx === -1) continue;
        const after = rawLine.slice(idx + file.path.length);
        const loc = /^:(\d+):(\d+)/.exec(after);
        return {
          file,
          line: loc ? Number(loc[1]) || undefined : undefined,
          column: loc ? Number(loc[2]) || undefined : undefined,
          exact: Boolean(loc),
        };
      }
    }
  }

  return null;
}

function isExternalLibraryUrl(filename: string, stack: string): string | null {
  const check = (value: string): string | null => {
    const match = HTTP_URL_PATTERN.exec(value);
    if (!match) return null;
    const url = match[0];
    // Do not misclassify localhost host origin as an external CDN library.
    if (/^https?:\/\/(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?\//i.test(url)) {
      return null;
    }
    return url;
  };
  return check(filename) ?? check(stack);
}

export function classifyRuntimeError(input: {
  message: string;
  filename?: string;
  lineno?: number;
  colno?: number;
  stack?: string;
  files: Record<string, ProjectFile>;
  activePageId: string | null;
  isPromiseRejection?: boolean;
}): ClassifiedRuntimeError {
  const rawMessage = input.message || 'Unknown runtime error.';
  const filename = input.filename ?? '';
  const stack = input.stack ?? '';
  const lineno = input.lineno && input.lineno > 0 ? input.lineno : undefined;
  const colno = input.colno && input.colno > 0 ? input.colno : undefined;

  // 1. Browser extension origin (chrome-extension://, moz-extension://, etc.)
  const extUrl = extractExtensionUrl(filename, stack);
  if (extUrl) {
    const parsedLoc = parseExtensionLocation(extUrl);
    const detailLines = [
      `Original error: ${rawMessage}`,
      `Extension source: ${parsedLoc.url}`,
    ];
    if (stack) detailLines.push(stack);
    return {
      category: 'browser-extension',
      severity: 'warning',
      origin: 'runtime',
      sourceLabel: 'Extension',
      fileId: null,
      line: parsedLoc.line ?? lineno,
      column: parsedLoc.column ?? colno,
      approximateLocation: false,
      message: 'Browser extension script attempted to access an API unavailable inside the isolated preview.',
      detail: detailLines.join('\n'),
      fatalToPreview: false,
    };
  }

  // 2. Project file attribution (only when filename or stack genuinely matches a project file)
  const matchedProject = findProjectFileInLocation(filename, stack, input.files);
  if (matchedProject) {
    const isSandboxCompat = SANDBOX_API_MESSAGE_PATTERN.test(rawMessage);
    const displayMsg = input.isPromiseRejection
      ? `Unhandled promise rejection: ${rawMessage}`
      : rawMessage;
    return {
      category: isSandboxCompat ? 'sandbox-compatibility' : 'project-runtime',
      severity: isSandboxCompat ? 'warning' : 'error',
      origin: 'runtime',
      sourceLabel: isSandboxCompat ? 'Compatibility' : 'Runtime',
      fileId: matchedProject.file.id,
      line: lineno ?? matchedProject.line,
      column: colno ?? matchedProject.column,
      approximateLocation: !matchedProject.exact && !lineno,
      message: displayMsg,
      detail: stack,
      fatalToPreview: !isSandboxCompat,
    };
  }

  // 3. External library CDN script
  const externalUrl = isExternalLibraryUrl(filename, stack);
  if (externalUrl) {
    return {
      category: 'external-library',
      severity: 'error',
      origin: 'runtime',
      sourceLabel: 'External',
      fileId: null,
      line: lineno,
      column: colno,
      approximateLocation: false,
      message: input.isPromiseRejection
        ? `Unhandled promise rejection: ${rawMessage}`
        : rawMessage,
      detail: stack || `External script: ${externalUrl}`,
      fatalToPreview: true,
    };
  }

  // 4. Sandbox compatibility error with unknown/inline origin (preserve user visibility without fabricating a file)
  if (SANDBOX_API_MESSAGE_PATTERN.test(rawMessage)) {
    return {
      category: 'sandbox-compatibility',
      severity: 'warning',
      origin: 'runtime',
      sourceLabel: 'Compatibility',
      fileId: null,
      line: lineno,
      column: colno,
      approximateLocation: false,
      message: `${rawMessage} (Preview sandbox restricts same-origin browser storage and service worker APIs.)`,
      detail: stack || (filename ? `Source: ${filename}` : ''),
      fatalToPreview: false,
    };
  }

  // 5. Inline script on active HTML page (only when filename is explicitly about:srcdoc)
  if (filename === 'about:srcdoc' && input.activePageId && input.files[input.activePageId]) {
    return {
      category: 'project-runtime',
      severity: 'error',
      origin: 'runtime',
      sourceLabel: 'Runtime',
      fileId: input.activePageId,
      line: lineno,
      column: colno,
      approximateLocation: true,
      message: input.isPromiseRejection
        ? `Unhandled promise rejection: ${rawMessage}`
        : rawMessage,
      detail: stack,
      fatalToPreview: true,
    };
  }

  // 6. Unknown source — never fabricate a project file path
  return {
    category: 'unknown',
    severity: 'error',
    origin: 'runtime',
    sourceLabel: 'Unknown',
    fileId: null,
    line: lineno,
    column: colno,
    approximateLocation: false,
    message: input.isPromiseRejection
      ? `Unhandled promise rejection: ${rawMessage}`
      : rawMessage,
    detail: stack || (filename ? `Source: ${filename}` : 'Source location unavailable.'),
    fatalToPreview: true,
  };
}

export function classifiedErrorToProblem(classified: ClassifiedRuntimeError): Problem {
  return {
    id: `runtime:${classified.category}:${createId('problem')}`,
    severity: classified.severity,
    origin: classified.origin,
    sourceCategory: classified.category,
    sourceLabel: classified.sourceLabel,
    file: classified.fileId,
    line: classified.line,
    column: classified.column,
    message: classified.message,
    detail: classified.detail || undefined,
    approximateLocation: classified.approximateLocation,
  };
}
