import type { ProjectFile } from '@/types';
import { classifyReference, resolveProjectReference } from '@/services/project/project-paths';

export const ASSET_URL_TOKEN_PREFIX = '__CC_ASSET__:';
const MAX_CSS_IMPORT_DEPTH = 12;

export interface MissingCssResource {
  referencingFile: string;
  missingPath: string;
}

export interface ResolvedCssResult {
  css: string;
  hasAssetTokens: boolean;
  referencedAssets: string[];
  dependencyFileIds: string[];
  missingResources: MissingCssResource[];
  warnings: string[];
}

function splitFragment(url: string): { base: string; fragment: string } {
  const hashIndex = url.indexOf('#');
  if (hashIndex < 0) return { base: url, fragment: '' };
  return { base: url.slice(0, hashIndex), fragment: url.slice(hashIndex) };
}

function unquote(value: string): string {
  const trimmed = value.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1);
  }
  return trimmed;
}

function escapeCssUrl(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

function rewriteSingleUrl(
  rawInner: string,
  stylesheetPath: string,
  assetPaths: ReadonlySet<string>,
  referencedAssets: Set<string>,
  missingResources: MissingCssResource[],
): { replacement: string; tokenized: boolean } {
  const raw = unquote(rawInner);
  const classified = classifyReference(raw, stylesheetPath);

  if (
    classified.kind === 'empty' ||
    classified.kind === 'fragment' ||
    classified.kind === 'external' ||
    classified.kind === 'data' ||
    classified.kind === 'blob'
  ) {
    return { replacement: `url("${escapeCssUrl(raw)}")`, tokenized: false };
  }

  if (classified.kind === 'unsafe' || classified.kind === 'escaping' || !classified.path) {
    missingResources.push({
      referencingFile: stylesheetPath,
      missingPath: raw,
    });
    return { replacement: 'url("data:,")', tokenized: false };
  }

  const { fragment } = splitFragment(raw);
  const resolved = classified.path;
  if (assetPaths.has(resolved)) {
    referencedAssets.add(resolved);
    return {
      replacement: `url("${ASSET_URL_TOKEN_PREFIX}${escapeCssUrl(resolved)}${escapeCssUrl(fragment)}")`,
      tokenized: true,
    };
  }

  missingResources.push({
    referencingFile: stylesheetPath,
    missingPath: resolved,
  });
  return { replacement: 'url("data:,")', tokenized: false };
}

function readStringLiteral(css: string, start: number): { end: number; value: string } {
  const quote = css[start];
  let index = start + 1;
  while (index < css.length) {
    const ch = css[index];
    if (ch === '\\') {
      index += 2;
      continue;
    }
    if (ch === quote) {
      return { end: index + 1, value: css.slice(start, index + 1) };
    }
    index += 1;
  }
  return { end: css.length, value: css.slice(start) };
}

function readParenContent(css: string, openParenIndex: number): { end: number; inner: string } {
  let index = openParenIndex + 1;
  let depth = 1;
  while (index < css.length) {
    const ch = css[index];
    if (ch === '"' || ch === "'") {
      index = readStringLiteral(css, index).end;
      continue;
    }
    if (ch === '/' && css[index + 1] === '*') {
      const close = css.indexOf('*/', index + 2);
      index = close === -1 ? css.length : close + 2;
      continue;
    }
    if (ch === '(') depth += 1;
    else if (ch === ')') {
      depth -= 1;
      if (depth === 0) {
        return { end: index + 1, inner: css.slice(openParenIndex + 1, index) };
      }
    }
    index += 1;
  }
  return { end: css.length, inner: css.slice(openParenIndex + 1) };
}

/**
 * Rewrite url(...) references in CSS text safely without corrupting comments or strings.
 */
export function rewriteCssUrls(
  css: string,
  stylesheetPath: string,
  assetPaths: ReadonlySet<string>,
): {
  css: string;
  hasAssetTokens: boolean;
  referencedAssets: string[];
  missingResources: MissingCssResource[];
} {
  const referencedAssets = new Set<string>();
  const missingResources: MissingCssResource[] = [];
  let hasAssetTokens = false;
  let output = '';
  let index = 0;

  while (index < css.length) {
    const ch = css[index];

    if (ch === '/' && css[index + 1] === '*') {
      const close = css.indexOf('*/', index + 2);
      const end = close === -1 ? css.length : close + 2;
      output += css.slice(index, end);
      index = end;
      continue;
    }

    if (ch === '"' || ch === "'") {
      const str = readStringLiteral(css, index);
      output += str.value;
      index = str.end;
      continue;
    }

    if (
      (ch === 'u' || ch === 'U') &&
      css.slice(index, index + 4).toLowerCase() === 'url(' &&
      (index === 0 || !/[a-z0-9_-]/i.test(css[index - 1] ?? ''))
    ) {
      const parsed = readParenContent(css, index + 3);
      const rewritten = rewriteSingleUrl(
        parsed.inner,
        stylesheetPath,
        assetPaths,
        referencedAssets,
        missingResources,
      );
      if (rewritten.tokenized) hasAssetTokens = true;
      output += rewritten.replacement;
      index = parsed.end;
      continue;
    }

    output += ch;
    index += 1;
  }

  return {
    css: output,
    hasAssetTokens,
    referencedAssets: [...referencedAssets],
    missingResources,
  };
}

function parseImportStatement(
  statement: string,
): { href: string; media: string } | null {
  const afterKeyword = statement.slice(7).trim();
  if (!afterKeyword) return null;

  if (afterKeyword.toLowerCase().startsWith('url(')) {
    const parsed = readParenContent(afterKeyword, 3);
    const href = unquote(parsed.inner);
    const media = afterKeyword.slice(parsed.end).replace(/;$/, '').trim();
    return { href, media };
  }

  if (afterKeyword.startsWith('"') || afterKeyword.startsWith("'")) {
    const str = readStringLiteral(afterKeyword, 0);
    const href = unquote(str.value);
    const media = afterKeyword.slice(str.end).replace(/;$/, '').trim();
    return { href, media };
  }

  return null;
}

function processCssFile(
  cssText: string,
  stylesheetPath: string,
  byPath: ReadonlyMap<string, ProjectFile>,
  assetPaths: ReadonlySet<string>,
  stack: Set<string>,
  depth: number,
  referencedAssets: Set<string>,
  dependencyFileIds: Set<string>,
  missingResources: MissingCssResource[],
  warnings: string[],
): { css: string; hasAssetTokens: boolean } {
  let hasAssetTokens = false;
  let out = '';
  let index = 0;

  while (index < cssText.length) {
    const ch = cssText[index];

    if (ch === '/' && cssText[index + 1] === '*') {
      const close = cssText.indexOf('*/', index + 2);
      const end = close === -1 ? cssText.length : close + 2;
      out += cssText.slice(index, end);
      index = end;
      continue;
    }

    if (ch === '"' || ch === "'") {
      const str = readStringLiteral(cssText, index);
      out += str.value;
      index = str.end;
      continue;
    }

    if (
      ch === '@' &&
      cssText.slice(index, index + 7).toLowerCase() === '@import' &&
      /\s/.test(cssText[index + 7] ?? '')
    ) {
      let cursor = index + 7;
      while (cursor < cssText.length) {
        const cur = cssText[cursor];
        if (cur === '"' || cur === "'") {
          cursor = readStringLiteral(cssText, cursor).end;
          continue;
        }
        if (cur === '/' && cssText[cursor + 1] === '*') {
          const close = cssText.indexOf('*/', cursor + 2);
          cursor = close === -1 ? cssText.length : close + 2;
          continue;
        }
        if (cur === ';' || cur === '{') {
          if (cur === ';') cursor += 1;
          break;
        }
        cursor += 1;
      }

      const statement = cssText.slice(index, cursor);
      const parsed = parseImportStatement(statement);
      if (parsed) {
        const classified = classifyReference(parsed.href, stylesheetPath);
        if (classified.kind === 'external') {
          out += statement;
          index = cursor;
          continue;
        }
        const resolved = resolveProjectReference(parsed.href, stylesheetPath);
        if (!resolved) {
          missingResources.push({
            referencingFile: stylesheetPath,
            missingPath: parsed.href,
          });
          index = cursor;
          continue;
        }
        if (stack.has(resolved)) {
          warnings.push(`Circular CSS @import detected: ${resolved} (from ${stylesheetPath}).`);
          index = cursor;
          continue;
        }
        if (depth >= MAX_CSS_IMPORT_DEPTH) {
          warnings.push(`Maximum CSS @import depth (${MAX_CSS_IMPORT_DEPTH}) exceeded at ${resolved}.`);
          index = cursor;
          continue;
        }
        const target = byPath.get(resolved);
        if (!target || target.language !== 'css') {
          missingResources.push({
            referencingFile: stylesheetPath,
            missingPath: resolved,
          });
          index = cursor;
          continue;
        }
        dependencyFileIds.add(target.id);
        stack.add(resolved);
        const nested = processCssFile(
          target.content,
          target.path,
          byPath,
          assetPaths,
          stack,
          depth + 1,
          referencedAssets,
          dependencyFileIds,
          missingResources,
          warnings,
        );
        stack.delete(resolved);
        if (nested.hasAssetTokens) hasAssetTokens = true;
        if (parsed.media) {
          out += `@media ${parsed.media} {\n${nested.css}\n}\n`;
        } else {
          out += `${nested.css}\n`;
        }
        index = cursor;
        continue;
      }
    }

    if (
      (ch === 'u' || ch === 'U') &&
      cssText.slice(index, index + 4).toLowerCase() === 'url(' &&
      (index === 0 || !/[a-z0-9_-]/i.test(cssText[index - 1] ?? ''))
    ) {
      const parsed = readParenContent(cssText, index + 3);
      const rewritten = rewriteSingleUrl(
        parsed.inner,
        stylesheetPath,
        assetPaths,
        referencedAssets,
        missingResources,
      );
      if (rewritten.tokenized) hasAssetTokens = true;
      out += rewritten.replacement;
      index = parsed.end;
      continue;
    }

    out += ch;
    index += 1;
  }

  return { css: out, hasAssetTokens };
}

export function resolveCssStylesheet(
  entryFile: ProjectFile,
  byPath: ReadonlyMap<string, ProjectFile>,
  assetPaths: ReadonlySet<string>,
): ResolvedCssResult {
  const referencedAssets = new Set<string>();
  const dependencyFileIds = new Set<string>([entryFile.id]);
  const missingResources: MissingCssResource[] = [];
  const warnings: string[] = [];
  const stack = new Set<string>([entryFile.path]);

  const result = processCssFile(
    entryFile.content,
    entryFile.path,
    byPath,
    assetPaths,
    stack,
    0,
    referencedAssets,
    dependencyFileIds,
    missingResources,
    warnings,
  );

  return {
    css: result.css,
    hasAssetTokens: result.hasAssetTokens,
    referencedAssets: [...referencedAssets],
    dependencyFileIds: [...dependencyFileIds],
    missingResources,
    warnings,
  };
}
