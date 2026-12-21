# Mafó Code

A fully **client-side HTML, CSS & JavaScript code compiler** — write code, run it instantly, and see the result in a live preview. Everything executes in your browser and every project is stored locally. **100% privacy guarantee: your code never leaves your machine. No servers, no accounts, no telemetry.**

---

## Features

- **Live Preview** — HTML, CSS, and JavaScript execute instantly in a sandboxed iframe as you type. No build step, no deploy, no refresh dance.
- **Professional Code Editor** — Monaco Editor (the engine inside VS Code) with syntax highlighting, intelligent autocomplete, bracket matching, and multi-cursor editing for HTML, CSS, and JavaScript.
- **Integrated Console** — `console.log`, errors, and warnings from your running code stream straight into an in-app console panel. Debug without opening DevTools.
- **Persistent Projects** — all projects are saved automatically to **IndexedDB** (via Dexie.js) in your browser's local storage. Close the tab, come back tomorrow — your work is exactly where you left it.
- **Themes & Preferences** — editor theme and layout preferences persist in LocalStorage.
- **ZIP Import / Export** — package a project and share it as a single `.zip` (JSZip), or import an existing one back in.
- **Single-file HTML export** — export the entry page as one self-contained `.html` file with stylesheets, scripts, and local assets inlined as data URLs.
- **Integrated terminal** — a small command console for project commands (`files`, `open`, `new`, `format`, `search`, `status`, and more).
- **100% Client-Side** — no backend, no database, no API calls. The entire tool is static files served to your browser; execution happens in a sandboxed iframe with editor language services running in Web Workers.

## Tech Stack

| Technology | Purpose |
|---|---|
| React | Component-based UI |
| TypeScript | Type safety and maintainable architecture |
| Vite | Fast development and optimized production build |
| Monaco Editor | VS Code-quality code editing |
| CSS Variables + Modular CSS | Cursor-inspired design system |
| Zustand | Lightweight application state management |
| IndexedDB + Dexie.js | Persistent local code storage |
| LocalStorage | Theme and editor preferences |
| JSZip | ZIP import and export |
| Lucide Icons | Consistent professional interface icons |
| Sandboxed iframe | HTML, CSS, and JavaScript execution |
| Web Workers | Editor language services and background processing |
| Vitest | Unit tests |
| Playwright | End-to-end smoke tests |

## Privacy

This tool is built on a simple principle: **your code is yours.**

- All execution happens client-side inside a sandboxed iframe.
- Projects live in IndexedDB on your device — clearing browser data clears projects.
- No analytics, no tracking, no network calls to any backend.
- You can run the whole app offline once loaded.

## Getting Started

```bash
# Install dependencies
npm install

# Start the development server
npm run dev

# Build for production
npm run build

# Run unit tests
npm run test

# Run end-to-end smoke tests (needs Playwright browsers: npx playwright install chromium)
npm run test:e2e
```

Then open the URL Vite prints (usually `http://localhost:5173`).

## Project Structure

```
mafo-code/
├── src/
│   ├── app/             # App shell, layout, global shortcuts
│   ├── components/      # Topbar, status bar, dialogs, toasts, error boundary
│   ├── constants/       # Preview presets, starter files
│   ├── features/        # Editor, preview, panels, projects, settings, search
│   ├── hooks/           # Autosave, theme, media query
│   ├── services/        # Runtime, storage, archive, project, search, format
│   ├── stores/          # Zustand stores (workspace store + guards)
│   ├── styles/          # CSS variables and design system
│   └── types/           # Shared TypeScript types
├── e2e/                 # Playwright smoke tests
├── index.html
├── vite.config.ts
└── package.json
```

## License

MIT
