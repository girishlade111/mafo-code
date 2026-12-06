import type { SourceFiles } from '@/types';
import { createRuntimeBridgeScript } from './runtime-bridge';

export interface PreviewDocumentOptions {
  instanceId: string;
  revision: number;
  restoreScroll?: { x: number; y: number };
}

const LOCAL_STYLE_BASENAMES = new Set(['style.css', 'styles.css', 'main.css']);
const LOCAL_SCRIPT_BASENAMES = new Set(['script.js', 'main.js', 'app.js']);

function isExternalReference(value: string): boolean {
  return /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(value.trim());
}

function normalizeReference(value: string): string {
  const withoutQuery = value.trim().split(/[?#]/, 1)[0] ?? '';
  const withoutPrefix = withoutQuery.replace(/^\.?\//, '').replace(/^\/+/, '');
  return withoutPrefix.toLowerCase();
}

export function isLocalStylesheetReference(href: string): boolean {
  if (!href || isExternalReference(href)) return false;
  const normalized = normalizeReference(href);
  const base = normalized.split('/').pop() ?? '';
  return normalized === 'style.css' || LOCAL_STYLE_BASENAMES.has(base);
}

export function isLocalScriptReference(src: string): boolean {
  if (!src || isExternalReference(src)) return false;
  const normalized = normalizeReference(src);
  const base = normalized.split('/').pop() ?? '';
  return normalized === 'script.js' || LOCAL_SCRIPT_BASENAMES.has(base);
}

function escapeScriptText(source: string): string {
  return source.replace(/<\/script/gi, '<\\/script');
}

function escapeStyleText(source: string): string {
  return source.replace(/<\/style/gi, '<\\/style');
}

function serializeDoctype(doc: Document): string {
  const doctype = doc.doctype;
  if (!doctype) return '<!DOCTYPE html>';
  const publicId = doctype.publicId ? ` PUBLIC "${doctype.publicId}"` : '';
  const systemId = doctype.systemId ? ` "${doctype.systemId}"` : '';
  return `<!DOCTYPE ${doctype.name}${publicId}${systemId}>`;
}

function ensureHeadMetadata(doc: Document): void {
  const head = doc.head;
  if (!head) return;
  if (!head.querySelector('meta[charset]')) {
    const charset = doc.createElement('meta');
    charset.setAttribute('charset', 'utf-8');
    head.insertBefore(charset, head.firstChild);
  }
  if (!head.querySelector('meta[name="viewport"]')) {
    const viewport = doc.createElement('meta');
    viewport.setAttribute('name', 'viewport');
    viewport.setAttribute('content', 'width=device-width, initial-scale=1.0');
    head.insertBefore(viewport, head.firstChild);
  }
}

/**
 * Compose a runnable preview document without executing user code in the host page.
 * The builder uses DOMParser (which does not run scripts) to normalize fragments
 * and full documents, remove references to the three local source files, and
 * inject the runtime bridge exactly once.
 */
export function buildPreviewDocument(sources: SourceFiles, options: PreviewDocumentOptions): string {
  if (typeof DOMParser === 'undefined') {
    throw new Error('DOMParser is not available in this environment.');
  }

  const { html, css, js } = sources;
  const parser = new DOMParser();
  const source = html.trim() ? html : '<!DOCTYPE html><html><head></head><body></body></html>';
  const doc = parser.parseFromString(source, 'text/html');

  if (!doc.head || !doc.body || !doc.documentElement) {
    throw new Error('The preview document could not be constructed.');
  }

  // Remove artifacts from a previous composition, if the user pasted them.
  doc.querySelectorAll('[data-code-compiler]').forEach((node) => node.remove());

  ensureHeadMetadata(doc);

  const bridge = doc.createElement('script');
  bridge.setAttribute('data-code-compiler', 'runtime-bridge');
  bridge.textContent = createRuntimeBridgeScript(
    options.instanceId,
    options.revision,
    options.restoreScroll ?? { x: 0, y: 0 },
  );
  doc.head.insertBefore(bridge, doc.head.firstChild);

  const style = doc.createElement('style');
  style.id = 'cc-injected-style';
  style.setAttribute('data-code-compiler', 'stylesheet');
  style.textContent = escapeStyleText(css);

  let stylePlaced = false;
  doc.querySelectorAll('link[href]').forEach((link) => {
    const href = link.getAttribute('href') ?? '';
    if (!isLocalStylesheetReference(href)) return;
    if (!stylePlaced) {
      link.replaceWith(style);
      stylePlaced = true;
    } else {
      link.remove();
    }
  });
  if (!stylePlaced) {
    doc.head.appendChild(style);
  }

  const script = doc.createElement('script');
  script.setAttribute('data-code-compiler', 'user-script');
  script.textContent = js.trim()
    ? `${escapeScriptText(js)}\n//# sourceURL=script.js`
    : '';

  let scriptPlaced = false;
  doc.querySelectorAll('script[src]').forEach((node) => {
    const src = node.getAttribute('src') ?? '';
    if (!isLocalScriptReference(src)) return;
    if (!scriptPlaced && js.trim()) {
      const type = node.getAttribute('type');
      if (type === 'module') script.setAttribute('type', 'module');
      node.replaceWith(script);
      scriptPlaced = true;
    } else {
      node.remove();
    }
  });
  if (!scriptPlaced && js.trim()) {
    doc.body.appendChild(script);
  }

  return `${serializeDoctype(doc)}${doc.documentElement.outerHTML}`;
}

/**
 * Prepare HTML for ZIP export without mutating the editor content.
 * Local stylesheet and script references are added only when missing.
 */
export function buildExportHtml(html: string): string {
  if (typeof DOMParser === 'undefined') {
    throw new Error('DOMParser is not available in this environment.');
  }

  const trimmed = html.trim();
  const looksLikeFullDocument = /<!doctype|<html[\s>]/i.test(trimmed);
  if (!trimmed) {
    return '<!DOCTYPE html>\n<html lang="en">\n<head>\n  <meta charset="UTF-8" />\n  <meta name="viewport" content="width=device-width, initial-scale=1.0" />\n  <title>Code Compiler Project</title>\n  <link rel="stylesheet" href="style.css" />\n</head>\n<body>\n  <script src="script.js"></script>\n</body>\n</html>\n';
  }

  if (!looksLikeFullDocument) {
    return `<!DOCTYPE html>\n<html lang="en">\n<head>\n  <meta charset="UTF-8" />\n  <meta name="viewport" content="width=device-width, initial-scale=1.0" />\n  <title>Code Compiler Project</title>\n  <link rel="stylesheet" href="style.css" />\n</head>\n<body>\n${html}\n  <script src="script.js"></script>\n</body>\n</html>\n`;
  }

  let result = html;
  const hasStyle = /<link\b[^>]*\bhref\s*=\s*["'](?:\.\/)?style\.css["'][^>]*>/i.test(result);
  const hasScript = /<script\b[^>]*\bsrc\s*=\s*["'](?:\.\/)?script\.js["'][^>]*>/i.test(result);

  if (!hasStyle) {
    const link = '  <link rel="stylesheet" href="style.css" />';
    if (/<\/head\s*>/i.test(result)) {
      result = result.replace(/<\/head\s*>/i, `${link}\n</head>`);
    } else if (/<head\b[^>]*>/i.test(result)) {
      result = result.replace(/<head\b[^>]*>/i, (match) => `${match}\n${link}`);
    } else {
      result = result.replace(/<html\b[^>]*>/i, (match) => `${match}\n<head>\n${link}\n</head>`);
    }
  }

  if (!hasScript) {
    const script = '  <script src="script.js"></script>';
    if (/<\/body\s*>/i.test(result)) {
      result = result.replace(/<\/body\s*>/i, `${script}\n</body>`);
    } else {
      result += `\n${script}\n`;
    }
  }

  return result;
}
