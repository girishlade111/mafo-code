import type { ProjectFile } from '@/types';
import { classifyReference, resolveProjectReference } from '@/services/project/project-paths';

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
    const rewrites: ModuleSpecifierRewrite[] = [];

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
      const target = byPath.get(resolved);
      if (!target || target.language !== 'javascript') {
        missingModules.push({ referencingFile: file.path, missingPath: resolved });
        continue;
      }
      visit(target);
      rewrites.push({
        start: item.start,
        end: item.end,
        resolvedPath: target.path,
      });
    }

    visiting.delete(file.path);
    visited.add(file.path);
    modules.push({
      fileId: file.id,
      path: file.path,
      code: `${file.content}\n//# sourceURL=${file.path}`,
      rewrites,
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
    const target = byPath.get(resolved);
    if (!target || target.language !== 'javascript') {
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
