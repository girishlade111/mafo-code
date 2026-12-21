import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  error: Error | null;
}

/**
 * Catches render-time errors anywhere below it so a single broken panel cannot
 * blank the whole workspace. Offers a reload and a copy-details action.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    // Keep the stack in the console for debugging; the UI shows the message.
    console.error('Mafó Code crashed while rendering.', error, info.componentStack);
  }

  private reload = (): void => {
    window.location.reload();
  };

  private copyDetails = (): void => {
    const error = this.state.error;
    if (!error) return;
    const details = `${error.name}: ${error.message}\n${error.stack ?? ''}`.trim();
    void navigator.clipboard?.writeText(details).catch(() => undefined);
  };

  render(): ReactNode {
    const error = this.state.error;
    if (!error) return this.props.children;

    return (
      <div className="crash-screen" role="alert">
        <div className="crash-screen__panel">
          <span className="crash-screen__icon" aria-hidden="true">
            <AlertTriangle size={22} strokeWidth={1.8} />
          </span>
          <h1 className="crash-screen__title">Mafó Code hit an error</h1>
          <p className="crash-screen__text">
            Something in the interface failed to render. Your projects are still saved in this
            browser. Reload to continue, or copy the details below if you want to report it.
          </p>
          <pre className="crash-screen__detail">{error.message || 'Unknown error'}</pre>
          <div className="crash-screen__actions">
            <button type="button" className="ui-button ui-button--primary" onClick={this.reload}>
              Reload workspace
            </button>
            <button type="button" className="ui-button ui-button--bordered" onClick={this.copyDetails}>
              Copy error details
            </button>
          </div>
        </div>
      </div>
    );
  }
}
