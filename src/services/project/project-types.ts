import type { AssetCategory, ProjectLanguage } from '@/types';

export const PROJECT_LANGUAGES: readonly ProjectLanguage[] = [
  'html',
  'css',
  'javascript',
  'jsx',
  'typescript',
  'tsx',
  'json',
  'markdown',
];

export const LANGUAGE_LABEL: Record<ProjectLanguage, string> = {
  html: 'HTML',
  css: 'CSS',
  javascript: 'JavaScript',
  jsx: 'JSX',
  typescript: 'TypeScript',
  tsx: 'TSX',
  json: 'JSON',
  markdown: 'Markdown',
};

export const LANGUAGE_COLOR_VAR: Record<ProjectLanguage, string> = {
  html: 'var(--html-color)',
  css: 'var(--css-color)',
  javascript: 'var(--javascript-color)',
  jsx: 'var(--javascript-color)',
  typescript: 'var(--javascript-color)',
  tsx: 'var(--javascript-color)',
  json: 'var(--javascript-color)',
  markdown: 'var(--css-color)',
};

export const MONACO_LANGUAGE: Record<ProjectLanguage, string> = {
  html: 'html',
  css: 'css',
  javascript: 'javascript',
  jsx: 'javascript',
  typescript: 'typescript',
  tsx: 'typescript',
  json: 'json',
  markdown: 'markdown',
};

export const ASSET_CATEGORIES: readonly AssetCategory[] = [
  'image',
  'svg',
  'font',
  'video',
  'audio',
];

export const ASSET_CATEGORY_LABEL: Record<AssetCategory, string> = {
  image: 'Image',
  svg: 'SVG',
  font: 'Font',
  video: 'Video',
  audio: 'Audio',
};

export interface ProjectImportFile {
  path: string;
  content: string;
  size?: number;
  origin?: 'file' | 'folder' | 'zip';
}
