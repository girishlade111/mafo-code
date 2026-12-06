import type { SourceFileId } from '@/types';

export interface SourceFileMeta {
  id: SourceFileId;
  name: string;
  language: string;
  monacoLanguage: string;
  tabLabel: string;
  colorVar: string;
}

export const SOURCE_FILES: readonly SourceFileMeta[] = [
  {
    id: 'html',
    name: 'index.html',
    language: 'HTML',
    monacoLanguage: 'html',
    tabLabel: 'index.html',
    colorVar: 'var(--html-color)',
  },
  {
    id: 'css',
    name: 'style.css',
    language: 'CSS',
    monacoLanguage: 'css',
    tabLabel: 'style.css',
    colorVar: 'var(--css-color)',
  },
  {
    id: 'js',
    name: 'script.js',
    language: 'JavaScript',
    monacoLanguage: 'javascript',
    tabLabel: 'script.js',
    colorVar: 'var(--javascript-color)',
  },
];

export const SOURCE_FILE_MAP: Record<SourceFileId, SourceFileMeta> = {
  html: SOURCE_FILES[0],
  css: SOURCE_FILES[1],
  js: SOURCE_FILES[2],
};

export function isSourceFileId(value: unknown): value is SourceFileId {
  return value === 'html' || value === 'css' || value === 'js';
}

export function sourceFileName(id: SourceFileId): string {
  return SOURCE_FILE_MAP[id].name;
}

export const DEFAULT_HTML = `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Code Compiler Demo</title>
  </head>
  <body>
    <main class="demo">
      <header class="demo__header">
        <p class="demo__eyebrow">Code Compiler</p>
        <h1>Build something small.</h1>
        <p class="demo__lede">
          Edit the HTML, CSS, and JavaScript files. The preview updates as you type.
        </p>
      </header>

      <section class="counter" aria-labelledby="counter-label">
        <h2 id="counter-label">Interaction test</h2>
        <p class="counter__value" id="count" aria-live="polite">0</p>
        <div class="counter__actions">
          <button id="decrement" type="button">Decrease</button>
          <button id="increment" type="button">Increase</button>
        </div>
      </section>

      <p class="demo__hint">Resize the preview to test the responsive layout.</p>
    </main>

    <link rel="stylesheet" href="style.css" />
    <script src="script.js"></script>
  </body>
</html>
`;

export const DEFAULT_CSS = `:root {
  color-scheme: light;
  --surface: #f7f6f2;
  --panel: #ffffff;
  --ink: #242522;
  --muted: #6b6c66;
  --line: #d9d7cf;
  --accent: #9a6b2f;
}

* {
  box-sizing: border-box;
}

body {
  margin: 0;
  min-height: 100vh;
  font-family: Inter, "Segoe UI", system-ui, sans-serif;
  color: var(--ink);
  background: var(--surface);
}

.demo {
  width: min(760px, 100%);
  margin: 0 auto;
  padding: clamp(24px, 6vw, 72px) clamp(18px, 4vw, 40px);
}

.demo__header {
  max-width: 520px;
}

.demo__eyebrow {
  margin: 0 0 10px;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--accent);
}

h1 {
  margin: 0;
  font-size: clamp(28px, 6vw, 44px);
  line-height: 1.1;
  letter-spacing: -0.02em;
}

.demo__lede {
  margin: 16px 0 0;
  font-size: 16px;
  line-height: 1.6;
  color: var(--muted);
}

.counter {
  margin-top: clamp(28px, 6vw, 48px);
  padding: 22px;
  border: 1px solid var(--line);
  border-radius: 6px;
  background: var(--panel);
}

.counter h2 {
  margin: 0;
  font-size: 13px;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--muted);
}

.counter__value {
  margin: 12px 0 18px;
  font-family: "JetBrains Mono", Consolas, monospace;
  font-size: 48px;
  font-variant-numeric: tabular-nums;
  line-height: 1;
}

.counter__actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

button {
  min-height: 34px;
  padding: 6px 14px;
  border: 1px solid var(--line);
  border-radius: 4px;
  background: transparent;
  color: var(--ink);
  font: inherit;
  font-size: 13px;
  cursor: pointer;
}

button:hover {
  border-color: var(--accent);
  color: var(--accent);
}

button:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

.demo__hint {
  margin-top: 20px;
  font-size: 12px;
  color: var(--muted);
}

@media (max-width: 560px) {
  .counter__value {
    font-size: 38px;
  }
}
`;

export const DEFAULT_JS = `const countOutput = document.querySelector("#count");
const incrementButton = document.querySelector("#increment");
const decrementButton = document.querySelector("#decrement");

let count = 0;

function render() {
  if (countOutput) {
    countOutput.textContent = String(count);
  }
}

incrementButton?.addEventListener("click", () => {
  count += 1;
  render();
  console.log("Count:", count);
});

decrementButton?.addEventListener("click", () => {
  count -= 1;
  render();
  console.log("Count:", count);
});

console.log("Code Compiler demo ready.");
`;

export const DEFAULT_SOURCES = {
  html: DEFAULT_HTML,
  css: DEFAULT_CSS,
  js: DEFAULT_JS,
};
