import type DOMPurifyModule from 'dompurify';
import {
  classifyProjectLanguage,
  resolveLocalReferenceParts,
} from '@/services/project/project-paths';

export type MarkdownLinkClassification =
  | { kind: 'fragment'; hash: string }
  | { kind: 'external'; url: string }
  | { kind: 'local-markdown'; path: string; hash: string }
  | { kind: 'local-html'; path: string; query: string; hash: string }
  | { kind: 'local-other'; path: string; query: string; hash: string }
  | { kind: 'unsafe'; reason: string };

export type MarkdownImageClassification =
  | { kind: 'local'; path: string }
  | { kind: 'external'; url: string }
  | { kind: 'safe-data'; url: string }
  | { kind: 'unsafe'; reason: string };

function hasControlChar(value: string): boolean {
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code <= 0x1f || code === 0x7f) return true;
  }
  return false;
}
const SAFE_EXTERNAL_LINK_PROTOCOL = /^(?:https?:|mailto:)/i;
const SAFE_EXTERNAL_IMAGE_PROTOCOL = /^https?:\/\//i;
const SAFE_RASTER_DATA_IMAGE = /^data:image\/(?:png|jpeg|jpg|webp|gif|avif);base64,[a-z0-9+/=\s]+$/i;
const SAFE_HEADING_ID = /^[a-z0-9][a-z0-9\-_:.]*$/i;

export function escapeHtmlText(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function classifyMarkdownLink(
  rawHref: string,
  sourcePath: string,
): MarkdownLinkClassification {
  const cleaned = rawHref.trim();
  if (!cleaned) {
    return { kind: 'unsafe', reason: 'Empty link target blocked.' };
  }
  if (hasControlChar(cleaned)) {
    return { kind: 'unsafe', reason: 'Control characters in link URL blocked.' };
  }
  if (/^(?:javascript|vbscript|data):/i.test(cleaned)) {
    return { kind: 'unsafe', reason: 'Active script or data link URL blocked.' };
  }
  if (cleaned.startsWith('#')) {
    return { kind: 'fragment', hash: cleaned };
  }
  if (cleaned.startsWith('//')) {
    return { kind: 'external', url: `https:${cleaned}` };
  }
  if (SAFE_EXTERNAL_LINK_PROTOCOL.test(cleaned)) {
    return { kind: 'external', url: cleaned };
  }
  if (/^[a-z][a-z0-9+.-]*:/i.test(cleaned)) {
    return { kind: 'unsafe', reason: 'Unsupported URL scheme blocked.' };
  }

  const local = resolveLocalReferenceParts(cleaned, sourcePath);
  if (!local) {
    return { kind: 'unsafe', reason: 'Path escapes virtual project root.' };
  }

  const resolvedPath = local.isDirectory && !local.path
    ? 'index.html'
    : local.isDirectory
      ? `${local.path}/index.html`
      : local.path;

  const lang = classifyProjectLanguage(resolvedPath);
  if (lang === 'markdown') {
    return { kind: 'local-markdown', path: resolvedPath, hash: local.hash };
  }
  if (lang === 'html') {
    return { kind: 'local-html', path: resolvedPath, query: local.query, hash: local.hash };
  }
  return { kind: 'local-other', path: resolvedPath, query: local.query, hash: local.hash };
}

export function classifyMarkdownImage(
  rawSrc: string,
  sourcePath: string,
): MarkdownImageClassification {
  const cleaned = rawSrc.trim();
  if (!cleaned) {
    return { kind: 'unsafe', reason: 'Empty image source.' };
  }
  if (hasControlChar(cleaned)) {
    return { kind: 'unsafe', reason: 'Control characters in image URL blocked.' };
  }
  if (/^(?:javascript|vbscript):/i.test(cleaned)) {
    return { kind: 'unsafe', reason: 'Active image URL blocked.' };
  }
  if (/^data:/i.test(cleaned)) {
    if (SAFE_RASTER_DATA_IMAGE.test(cleaned)) {
      return { kind: 'safe-data', url: cleaned };
    }
    return { kind: 'unsafe', reason: 'Untrusted data URL blocked in Markdown image.' };
  }
  if (SAFE_EXTERNAL_IMAGE_PROTOCOL.test(cleaned)) {
    return { kind: 'external', url: cleaned };
  }
  if (/^blob:/i.test(cleaned)) {
    return { kind: 'unsafe', reason: 'Arbitrary blob URL rejected.' };
  }
  if (/^[a-z][a-z0-9+.-]*:/i.test(cleaned)) {
    return { kind: 'unsafe', reason: 'Unsupported image protocol blocked.' };
  }

  const local = resolveLocalReferenceParts(cleaned, sourcePath);
  if (!local || !local.path || local.isDirectory) {
    return { kind: 'unsafe', reason: 'Local image path escapes project root or is invalid.' };
  }
  return { kind: 'local', path: local.path };
}

const ALLOWED_TAGS = new Set([
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'p',
  'br',
  'hr',
  'ul',
  'ol',
  'li',
  'blockquote',
  'pre',
  'code',
  'strong',
  'b',
  'em',
  'i',
  'del',
  's',
  'table',
  'thead',
  'tbody',
  'tfoot',
  'tr',
  'th',
  'td',
  'a',
  'img',
  'input',
  'span',
  'div',
  'sup',
  'sub',
]);

const FORBIDDEN_TAGS = [
  'script',
  'style',
  'iframe',
  'object',
  'embed',
  'svg',
  'math',
  'form',
  'button',
  'textarea',
  'select',
  'option',
  'link',
  'meta',
  'base',
  'noscript',
  'template',
  'audio',
  'video',
  'source',
];

const ALLOWED_ATTRS = [
  'href',
  'src',
  'alt',
  'title',
  'id',
  'class',
  'type',
  'checked',
  'disabled',
  'colspan',
  'rowspan',
  'rel',
  'target',
  'start',
  'data-md-link-kind',
  'data-md-path',
  'data-md-hash',
  'data-md-query',
  'data-md-href',
  'data-md-asset-path',
  'data-md-missing',
  'data-md-unsafe',
  'data-md-alt',
];

function stripDangerousTagsFallback(html: string): string {
  // Defense-in-depth fallback used only when DOMPurify lacks a DOM window (e.g., plain Node).
  let output = html;
  for (const tag of FORBIDDEN_TAGS) {
    const paired = new RegExp(`<${tag}\\b[^>]*>[\\s\\S]*?<\\/${tag}>`, 'gi');
    const self = new RegExp(`<${tag}\\b[^>]*\\/?>`, 'gi');
    output = output.replace(paired, '').replace(self, '');
  }
  output = output.replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');
  output = output.replace(/\sstyle\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');
  return output;
}

type PurifyLike = typeof DOMPurifyModule;

const ALLOWED_ATTR_SET = new Set(ALLOWED_ATTRS.concat(['loading', 'decoding']));

let configuredHooks = false;

function ensurePurifyHooks(purify: PurifyLike): void {
  if (configuredHooks) return;
  configuredHooks = true;

  purify.addHook('uponSanitizeElement', (node) => {
    const el = node as Element;
    if (!el || el.nodeType !== 1) return;
    const tag = el.tagName?.toLowerCase();
    if (tag === 'input') {
      const inputType = (el.getAttribute('type') ?? '').toLowerCase();
      if (inputType !== 'checkbox') {
        el.parentNode?.removeChild(el);
        return;
      }
      el.setAttribute('disabled', '');
    }
  });

  purify.addHook('afterSanitizeAttributes', (node) => {
    const el = node as Element;
    if (!el || el.nodeType !== 1) return;
    const tag = el.tagName?.toLowerCase();

    for (const attrName of Array.from(el.attributes).map((a) => a.name.toLowerCase())) {
      if (attrName.startsWith('data-') && !ALLOWED_ATTR_SET.has(attrName)) {
        el.removeAttribute(attrName);
      }
    }

    if (el.hasAttribute('id')) {
      const id = el.getAttribute('id') ?? '';
      if (!SAFE_HEADING_ID.test(id)) {
        el.removeAttribute('id');
      }
    }

    if (tag === 'a') {
      const href = el.getAttribute('href') ?? '';
      if (href && /^(?:javascript|vbscript|data):/i.test(href.trim())) {
        el.removeAttribute('href');
        el.setAttribute('data-md-unsafe', '1');
      }
      const kind = el.getAttribute('data-md-link-kind');
      if (kind === 'external') {
        el.setAttribute('target', '_blank');
        el.setAttribute('rel', 'noopener noreferrer');
      } else {
        el.removeAttribute('target');
      }
    }

    if (tag === 'img') {
      const src = el.getAttribute('src') ?? '';
      if (src) {
        const safe =
          SAFE_EXTERNAL_IMAGE_PROTOCOL.test(src) ||
          SAFE_RASTER_DATA_IMAGE.test(src) ||
          /^blob:/i.test(src);
        if (!safe) {
          el.removeAttribute('src');
        }
      }
      el.setAttribute('loading', 'lazy');
      el.setAttribute('decoding', 'async');
    }

    if (tag === 'input') {
      el.setAttribute('type', 'checkbox');
      el.setAttribute('disabled', '');
    }
  });
}

export function sanitizeMarkdownHtml(
  rawHtml: string,
  purifyInstance?: PurifyLike | null,
): string {
  if (!rawHtml) return '';
  if (purifyInstance && typeof purifyInstance.sanitize === 'function') {
    ensurePurifyHooks(purifyInstance);
    return purifyInstance.sanitize(rawHtml, {
      ALLOWED_TAGS: Array.from(ALLOWED_TAGS),
      ALLOWED_ATTR: ALLOWED_ATTRS,
      FORBID_TAGS: FORBIDDEN_TAGS,
      FORBID_ATTR: ['style', 'srcset', 'formaction', 'xlink:href'],
      ALLOW_ARIA_ATTR: true,
      ALLOW_DATA_ATTR: true,
    });
  }
  return stripDangerousTagsFallback(rawHtml);
}
