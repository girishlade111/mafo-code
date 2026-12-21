import type { ProjectFile } from '@/types';
import { isScriptLanguage } from '@/types';
import { classifyReference, resolveProjectReference } from '@/services/project/project-paths';
import { needsTranspile, transpileSource } from './transpiler';

export interface MissingJsModule {
  referencingFile: string;
  missingPath: string;
}

export interface ModuleSpecifierRewrite {
  start: number;
  end: number;
  resolvedPath: string;
}

export interface ResolvedModuleUnit {
  fileId: string;
  path: string;
  code: string;
  /** Ordered replacements of local static import/export specifiers -> resolved project paths. */
  rewrites: ModuleSpecifierRewrite[];
}

export interface ModuleGraphResult {
  modules: ResolvedModuleUnit[];
  dependencyFileIds: string[];
  missingModules: MissingJsModule[];
  warnings: string[];
}

const IMPORT_EXPORT_SPECIFIER =
  /(?:^|[;\n\r{}])\s*(?:import(?:\s+[\s\S]*?\s+from\s*|\s*)|export\s+(?:\*(?:\s+as\s+[$\w]+)?|\{[^}]*\})\s+from\s*)(['"])([^'"]+)\1/gm;

const MARKER_PREFIX = '__CC_MODULE_SPECIFIER_';
const MARKER_SUFFIX = '__';

/**
 * Resolve a project path to a script-capable file. Extensionless imports
 * ("../utils/format") fall back to the supported script extensions.
 */
function resolveScriptTarget(
  resolvedPath: string,
  byPath: ReadonlyMap<string, ProjectFile>,
): ProjectFile | null {
  const direct = byPath.get(resolvedPath);
  if (direct) return isScriptLanguage(direct.language) ? direct : null;
  const candidates = [
    '.js',
    '.mjs',
    '.jsx',
    '.ts',
    '.tsx',
    '/index.js',
    '/index.mjs',
    '/index.jsx',
    '/index.ts',
    '/index.tsx',
  ];
  for (const suffix of candidates) {
    const candidate = byPath.get(`${resolvedPath}${suffix}`);
    if (candidate && isScriptLanguage(candidate.language)) return candidate;
  }
  return null;
}

function findStaticSpecifiers(
  code: string,
): Array<{ start: number; end: number; specifier: string }> {
  const results: Array<{ start: number; end: number; specifier: string }> = [];
  let match: RegExpExecArray | null;
  IMPORT_EXPORT_SPECIFIER.lastIndex = 0;
  while ((match = IMPORT_EXPORT_SPECIFIER.exec(code)) !== null) {
    const full = match[0];
    const quote = match[1];
    const specifier = match[2];
    const quoted = `${quote}${specifier}${quote}`;
    const relOffset = full.lastIndexOf(quoted);
    if (relOffset === -1) continue;
    const start = match.index + relOffset + 1;
    const end = start + specifier.length;
    results.push({ start, end, specifier });
  }
  return results;
}

interface PreparedUnit {
  code: string;
  rewrites: ModuleSpecifierRewrite[];
}

/**
 * Rewrite local static import/export specifiers to resolved project paths.
 * For transpiled languages the specifiers are swapped for unique markers before
 * the transform and located again afterwards, so offsets stay correct even
 * though JSX/TypeScript transpilation changes the source length.
 */
function prepareUnitCode(
  file: ProjectFile,
  targets: Array<{ start: number; end: number; resolvedPath: string }>,
): PreparedUnit {
  if (targets.length === 0) {
    const transpiled = transpileSource(file.content, file.language, file.path);
    return { code: transpiled.code, rewrites: [] };
  }

  const transpiling = needsTranspile(file.language);
  let source = file.content;
  const markers: Array<{ marker: string; resolvedPath: string }> = [];

  // Apply replacements from the end so earlier offsets stay valid.
  const ordered = [...targets].sort((a, b) => b.start - a.start);
  ordered.forEach((target, index) => {
    if (!transpiling) return;
    const marker = `${MARKER_PREFIX}${index}${MARKER_SUFFIX}`;
    source = `${source.slice(0, target.start)}${marker}${source.slice(target.end)}`;
    markers.push({ marker, resolvedPath: target.resolvedPath });
  });

  if (!transpiling) {
    const rewrites = [...targets]
      .sort((a, b) => a.start - b.start)
      .map((target) => ({
        start: target.start,
        end: target.end,
        resolvedPath: target.resolvedPath,
      }));
    return { code: source, rewrites };
  }

  const transpiled = transpileSource(source, file.language, file.path);
  const rewrites: ModuleSpecifierRewrite[] = [];
  for (const entry of markers) {
    const index = transpiled.code.indexOf(entry.marker);
    if (index === -1) continue;
    rewrites.push({
      start: index,
      end: index + entry.marker.length,
      resolvedPath: entry.resolvedPath,
    });
  }
  rewrites.sort((a, b) => a.start - b.start);
  return { code: transpiled.code, rewrites };
}

/**
 * Resolve static ES module dependencies starting from entryModule in topological order
 * (dependencies before dependents) so frame-owned Blob URLs can be created bottom-up.
 */
export function resolveEsModuleGraph(
  entryModule: ProjectFile,
  byPath: ReadonlyMap<string, ProjectFile>,
): ModuleGraphResult {
  const visited = new Set<string>();
  const visiting = new Set<string>();
  const modules: ResolvedModuleUnit[] = [];
  const dependencyFileIds = new Set<string>();
  const missingModules: MissingJsModule[] = [];
  const warnings: string[] = [];

  function visit(file: ProjectFile): void {
    if (visited.has(file.path)) return;
    if (visiting.has(file.path)) {
      warnings.push(`Circular ES module import detected at ${file.path}.`);
      return;
    }
    visiting.add(file.path);
    dependencyFileIds.add(file.id);

    const specifiers = findStaticSpecifiers(file.content);
    const targets: Array<{ start: number; end: number; resolvedPath: string }> = [];

    for (const item of specifiers) {
      const classified = classifyReference(item.specifier, file.path);
      if (classified.kind === 'external' || classified.kind === 'data' || classified.kind === 'blob') {
        continue;
      }
      const resolved = resolveProjectReference(item.specifier, file.path);
      if (!resolved) {
        missingModules.push({ referencingFile: file.path, missingPath: item.specifier });
        continue;
      }
      const target = resolveScriptTarget(resolved, byPath);
      if (!target) {
        missingModules.push({ referencingFile: file.path, missingPath: resolved });
        continue;
      }
      visit(target);
      targets.push({
        start: item.start,
        end: item.end,
        resolvedPath: target.path,
      });
    }

    visiting.delete(file.path);
    visited.add(file.path);

    const prepared = prepareUnitCode(file, targets);
    modules.push({
      fileId: file.id,
      path: file.path,
      code: `${prepared.code}\n//# sourceURL=${file.path}`,
      rewrites: prepared.rewrites,
    });
  }

  visit(entryModule);

  return {
    modules,
    dependencyFileIds: [...dependencyFileIds],
    missingModules,
    warnings,
  };
}

/**
 * Resolve static ES module dependencies referenced directly by an inline <script type="module">.
 */
export function resolveInlineModuleDependencies(
  inlineCode: string,
  pagePath: string,
  byPath: ReadonlyMap<string, ProjectFile>,
): {
  rewrites: ModuleSpecifierRewrite[];
  modules: ResolvedModuleUnit[];
  dependencyFileIds: string[];
  missingModules: MissingJsModule[];
  warnings: string[];
} {
  const specifiers = findStaticSpecifiers(inlineCode);
  const rewrites: ModuleSpecifierRewrite[] = [];
  const modulesByPath = new Map<string, ResolvedModuleUnit>();
  const dependencyFileIds = new Set<string>();
  const missingModules: MissingJsModule[] = [];
  const warnings: string[] = [];

  for (const item of specifiers) {
    const classified = classifyReference(item.specifier, pagePath);
    if (classified.kind === 'external' || classified.kind === 'data' || classified.kind === 'blob') {
      continue;
    }
    const resolved = resolveProjectReference(item.specifier, pagePath);
    if (!resolved) {
      missingModules.push({ referencingFile: pagePath, missingPath: item.specifier });
      continue;
    }
    const target = resolveScriptTarget(resolved, byPath);
    if (!target) {
      missingModules.push({ referencingFile: pagePath, missingPath: resolved });
      continue;
    }
    const sub = resolveEsModuleGraph(target, byPath);
    for (const mod of sub.modules) {
      if (!modulesByPath.has(mod.path)) {
        modulesByPath.set(mod.path, mod);
      }
    }
    for (const id of sub.dependencyFileIds) dependencyFileIds.add(id);
    missingModules.push(...sub.missingModules);
    warnings.push(...sub.warnings);
    rewrites.push({
      start: item.start,
      end: item.end,
      resolvedPath: target.path,
    });
  }

  return {
    rewrites,
    modules: [...modulesByPath.values()],
    dependencyFileIds: [...dependencyFileIds],
    missingModules,
    warnings,
  };
}
