import type { Marked } from 'marked';
import type DOMPurifyModule from 'dompurify';
import {
  classifyMarkdownImage,
  classifyMarkdownLink,
  escapeHtmlText,
  sanitizeMarkdownHtml,
} from './markdown-security';

export interface RenderedMarkdownResult {
  html: string;
  referencedLocalAssets: string[];
  unsafeReferences: Array<{ raw: string; reason: string }>;
}

interface MarkdownDeps {
  Marked: typeof Marked;
  purify: typeof DOMPurifyModule | null;
}

let cachedDepsPromise: Promise<MarkdownDeps> | null = null;

/**
 * Lazy-load Markdown parser and DOMPurify only when Markdown preview is activated.
 */
export async function loadMarkdownDependencies(): Promise<MarkdownDeps> {
  if (!cachedDepsPromise) {
    cachedDepsPromise = Promise.all([import('marked'), import('dompurify')]).then(
      ([markedMod, purifyMod]) => {
        const rawPurify = purifyMod.default as unknown as
          | typeof DOMPurifyModule
          | ((win: Window) => typeof DOMPurifyModule);
        let purify: typeof DOMPurifyModule | null = null;
        if (typeof window !== 'undefined') {
          if (typeof (rawPurify as typeof DOMPurifyModule).sanitize === 'function') {
            purify = rawPurify as typeof DOMPurifyModule;
          } else if (typeof rawPurify === 'function') {
            purify = rawPurify(window);
          }
        }
        return {
          Marked: markedMod.Marked,
          purify,
        };
      },
    );
  }
  return cachedDepsPromise;
}

export function slugifyHeading(text: string): string {
  const plain = text
    .toLowerCase()
    .replace(/<[^>]+>/g, '')
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
  return plain || 'section';
}

export function renderMarkdownDocumentSync(
  source: string,
  options: {
    sourcePath: string;
    deps: MarkdownDeps;
  },
): RenderedMarkdownResult {
  const referencedSet = new Set<string>();
  const unsafeReferences: Array<{ raw: string; reason: string }> = [];
  const headingCounts = new Map<string, number>();

  const instance = new options.deps.Marked({
    gfm: true,
    breaks: false,
    pedantic: false,
  });

  instance.use({
    renderer: {
      // Raw HTML is treated strictly as literal escaped text by default (never executed).
      html(token) {
        return escapeHtmlText(token.text ?? '');
      },

      heading(token) {
        const depth = Math.min(6, Math.max(1, token.depth));
        const inner = this.parser.parseInline(token.tokens);
        const baseSlug = slugifyHeading(token.text ?? '');
        const count = (headingCounts.get(baseSlug) ?? 0) + 1;
        headingCounts.set(baseSlug, count);
        const id = count === 1 ? baseSlug : `${baseSlug}-${count}`;
        return `<h${depth} id="${escapeHtmlText(id)}">${inner}</h${depth}>\n`;
      },

      link(token) {
        const rawHref = token.href ?? '';
        const text = this.parser.parseInline(token.tokens);
        const titleAttr = token.title ? ` title="${escapeHtmlText(token.title)}"` : '';
        const classified = classifyMarkdownLink(rawHref, options.sourcePath);

        if (classified.kind === 'unsafe') {
          unsafeReferences.push({ raw: rawHref, reason: classified.reason });
          return `<span class="md-unsafe-link" data-md-unsafe="1" title="${escapeHtmlText(classified.reason)}">${text}</span>`;
        }
        if (classified.kind === 'fragment') {
          return `<a href="${escapeHtmlText(classified.hash)}" data-md-link-kind="fragment" data-md-hash="${escapeHtmlText(classified.hash)}"${titleAttr}>${text}</a>`;
        }
        if (classified.kind === 'external') {
          return `<a href="${escapeHtmlText(classified.url)}" data-md-link-kind="external" data-md-href="${escapeHtmlText(classified.url)}" target="_blank" rel="noopener noreferrer"${titleAttr}>${text}</a>`;
        }
        if (classified.kind === 'local-markdown') {
          return `<a href="#${escapeHtmlText(classified.path)}" data-md-link-kind="markdown" data-md-path="${escapeHtmlText(classified.path)}" data-md-hash="${escapeHtmlText(classified.hash)}"${titleAttr}>${text}</a>`;
        }
        if (classified.kind === 'local-html') {
          return `<a href="#${escapeHtmlText(classified.path)}" data-md-link-kind="html" data-md-path="${escapeHtmlText(classified.path)}" data-md-query="${escapeHtmlText(classified.query)}" data-md-hash="${escapeHtmlText(classified.hash)}"${titleAttr}>${text}</a>`;
        }
        return `<a href="#${escapeHtmlText(classified.path)}" data-md-link-kind="other" data-md-path="${escapeHtmlText(classified.path)}" data-md-hash="${escapeHtmlText(classified.hash)}"${titleAttr}>${text}</a>`;
      },

      image(token) {
        const rawSrc = token.href ?? '';
        const alt = token.text ?? '';
        const titleAttr = token.title ? ` title="${escapeHtmlText(token.title)}"` : '';
        const classified = classifyMarkdownImage(rawSrc, options.sourcePath);

        if (classified.kind === 'unsafe') {
          unsafeReferences.push({ raw: rawSrc, reason: classified.reason });
          return `<span class="md-image-blocked" data-md-unsafe="1" title="${escapeHtmlText(classified.reason)}">Blocked image: ${escapeHtmlText(alt || rawSrc)}</span>`;
        }
        if (classified.kind === 'local') {
          referencedSet.add(classified.path);
          return `<img alt="${escapeHtmlText(alt)}" data-md-asset-path="${escapeHtmlText(classified.path)}" data-md-alt="${escapeHtmlText(alt)}"${titleAttr}>`;
        }
        return `<img src="${escapeHtmlText(classified.url)}" alt="${escapeHtmlText(alt)}"${titleAttr}>`;
      },
    },
  });

  const rawHtml = instance.parse(source, { async: false });
  const sanitized = sanitizeMarkdownHtml(rawHtml, options.deps.purify);

  return {
    html: sanitized,
    referencedLocalAssets: Array.from(referencedSet),
    unsafeReferences,
  };
}

export async function renderMarkdownDocument(
  source: string,
  options: { sourcePath: string },
): Promise<RenderedMarkdownResult> {
  const deps = await loadMarkdownDependencies();
  return renderMarkdownDocumentSync(source, {
    sourcePath: options.sourcePath,
    deps,
  });
}
