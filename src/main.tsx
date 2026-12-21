import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@/styles/tokens.css';
import '@/styles/dark-theme.css';
import '@/styles/light-theme.css';
import '@/styles/global.css';

export const PREVIEW_FRAME_NAME = '__cc_preview_frame__';

function isRunningInsideOwnPreview(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return (
      window.parent !== window &&
      (window.name === PREVIEW_FRAME_NAME ||
        (window.origin === 'null' &&
          Boolean(
            document
              .querySelector('meta[name="description"]')
              ?.getAttribute('content')
              ?.includes('Mafó Code'),
          )))
    );
  } catch {
    return false;
  }
}

async function bootstrap(): Promise<void> {
  if (isRunningInsideOwnPreview()) {
    try {
      window.parent.postMessage(
        {
          __codeCompilerHostFallback: 1,
          url: window.location.href,
        },
        '*',
      );
    } catch {
      // Ignore postMessage failures inside blocked preview contexts.
    }

    const container = document.getElementById('root');
    if (container) {
      const box = document.createElement('div');
      box.style.cssText =
        'font-family:system-ui,sans-serif;padding:24px;color:#d5d5d5;background:#18191a;min-height:100vh;box-sizing:border-box;';
      const title = document.createElement('h1');
      title.style.cssText = 'font-size:15px;margin:0 0 8px;';
      title.textContent = 'Preview navigation blocked';
      const msg = document.createElement('p');
      msg.style.cssText = 'font-size:13px;color:#a5a5a5;margin:0;';
      msg.textContent =
        'A navigation request attempted to leave the virtual project preview. Restoring the project page.';
      box.append(title, msg);
      container.replaceChildren(box);
    }
    return;
  }

  const [{ App }, { ErrorBoundary }] = await Promise.all([
    import('@/app/App'),
    import('@/components/ErrorBoundary'),
  ]);
  const container = document.getElementById('root');
  if (!container) {
    throw new Error('Root element not found.');
  }

  createRoot(container).render(
    <StrictMode>
      <ErrorBoundary>
        <App />
      </ErrorBoundary>
    </StrictMode>,
  );

  // Offline support: register the generated service worker after first paint.
  if ('serviceWorker' in navigator && import.meta.env.PROD) {
    void import('virtual:pwa-register')
      .then(({ registerSW }) => {
        registerSW({ immediate: false });
      })
      .catch(() => {
        // Offline caching is best-effort; the app works without it.
      });
  }
}

void bootstrap();
