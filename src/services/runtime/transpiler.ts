import { transform } from 'sucrase';
import type { ProjectLanguage } from '@/types';

export interface TranspileResult {
  ok: boolean;
  code: string;
  error?: string;
}

/**
 * Languages that need a transform pass before the browser can execute them.
 * Plain JavaScript and JSON pass through untouched.
 */
export function needsTranspile(language: ProjectLanguage): boolean {
  return language === 'jsx' || language === 'typescript' || language === 'tsx';
}

function transformsFor(language: ProjectLanguage): Array<'jsx' | 'typescript'> {
  if (language === 'jsx') return ['jsx'];
  if (language === 'typescript') return ['typescript'];
  return ['jsx', 'typescript'];
}

function filePathFor(language: ProjectLanguage, path: string): string {
  const base = path.replace(/\.[^./]+$/, '');
  if (language === 'jsx') return `${base}.jsx`;
  if (language === 'typescript') return `${base}.ts`;
  return `${base}.tsx`;
}

/**
 * Transpile JSX/TypeScript to browser JavaScript with Sucrase.
 * Synchronous and fully local: no network, no eval.
 */
export function transpileSource(
  code: string,
  language: ProjectLanguage,
  path = 'module',
): TranspileResult {
  if (!needsTranspile(language)) {
    return { ok: true, code };
  }
  try {
    const result = transform(code, {
      transforms: transformsFor(language),
      filePath: filePathFor(language, path),
      production: true,
    });
    return { ok: true, code: result.code };
  } catch (error) {
    return {
      ok: false,
      code,
      error: error instanceof Error ? error.message : 'Transpile failed.',
    };
  }
}
