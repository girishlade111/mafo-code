import type { ProjectLanguage } from '@/types';

export interface FormatOptions {
  tabSize: number;
  printWidth?: number;
}

export interface FormatResult {
  ok: boolean;
  content: string;
  changed: boolean;
  error?: string;
}

type PrettierModule = typeof import('prettier/standalone');
type PrettierPlugin = import('prettier').Plugin;

const PARSER_BY_LANGUAGE: Partial<Record<ProjectLanguage, string>> = {
  html: 'html',
  css: 'css',
  javascript: 'babel',
  json: 'json',
  markdown: 'markdown',
};

let prettierPromise: Promise<{
  prettier: PrettierModule;
  plugins: Record<string, PrettierPlugin>;
}> | null = null;

async function loadPrettier() {
  if (!prettierPromise) {
    prettierPromise = (async () => {
      const [prettier, estree, babel, html, postcss, markdown, typescript] = await Promise.all([
        import('prettier/standalone'),
        import('prettier/plugins/estree'),
        import('prettier/plugins/babel'),
        import('prettier/plugins/html'),
        import('prettier/plugins/postcss'),
        import('prettier/plugins/markdown'),
        import('prettier/plugins/typescript'),
      ]);
      return {
        prettier: prettier.default ?? prettier,
        plugins: {
          estree: (estree.default ?? estree) as PrettierPlugin,
          babel: (babel.default ?? babel) as PrettierPlugin,
          html: (html.default ?? html) as PrettierPlugin,
          postcss: (postcss.default ?? postcss) as PrettierPlugin,
          markdown: (markdown.default ?? markdown) as PrettierPlugin,
          typescript: (typescript.default ?? typescript) as PrettierPlugin,
        },
      };
    })();
  }
  return prettierPromise;
}

export function canFormatLanguage(language: ProjectLanguage): boolean {
  return Boolean(PARSER_BY_LANGUAGE[language]);
}

/**
 * Format a project file with Prettier. Runs entirely in the browser; no network.
 * Returns the original content unchanged when the language has no formatter.
 */
export async function formatSource(
  content: string,
  language: ProjectLanguage,
  options: FormatOptions,
): Promise<FormatResult> {
  const parser = PARSER_BY_LANGUAGE[language];
  if (!parser) {
    return {
      ok: false,
      content,
      changed: false,
      error: `Formatting is not supported for ${language} files.`,
    };
  }
  if (!content.trim()) {
    return { ok: true, content, changed: false };
  }

  try {
    const { prettier, plugins } = await loadPrettier();
    const pluginList: PrettierPlugin[] = [plugins.estree, plugins.typescript];
    if (language === 'html') pluginList.push(plugins.html);
    if (language === 'css') pluginList.push(plugins.postcss);
    if (language === 'javascript' || language === 'json') pluginList.push(plugins.babel);
    if (language === 'markdown') pluginList.push(plugins.markdown);

    const formatted = await prettier.format(content, {
      parser,
      plugins: pluginList,
      tabWidth: options.tabSize,
      printWidth: options.printWidth ?? 100,
      useTabs: false,
      semi: true,
      singleQuote: false,
      trailingComma: 'es5',
      bracketSpacing: true,
      htmlWhitespaceSensitivity: 'css',
      endOfLine: 'lf',
    });

    return {
      ok: true,
      content: formatted,
      changed: formatted !== content,
    };
  } catch (error) {
    return {
      ok: false,
      content,
      changed: false,
      error: error instanceof Error ? error.message : 'The file could not be formatted.',
    };
  }
}
