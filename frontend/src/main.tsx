import React, { Component, ErrorInfo, ReactNode } from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './App';
import './index.css';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('SentinelOps React ErrorBoundary caught:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#0C0E12] text-zinc-100 flex items-center justify-center p-6">
          <div className="max-w-lg w-full p-6 rounded-md border border-rose-500/40 bg-zinc-900/90 shadow-2xl font-mono space-y-4">
            <div className="flex items-center space-x-2 text-rose-400 font-bold text-sm uppercase tracking-wider">
              <span>⚠️ SentinelOps Diagnostic Fallback</span>
            </div>
            <p className="text-xs text-zinc-400">
              An unexpected component error occurred during telemetry rendering.
            </p>
            <div className="p-3 rounded bg-zinc-950 border border-zinc-800 text-[11px] text-rose-300 overflow-x-auto">
              <code>{this.state.error?.message || 'Unknown runtime error'}</code>
            </div>
            <div className="pt-2 flex justify-end">
              <button
                onClick={() => window.location.reload()}
                className="px-3 py-1.5 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-semibold transition-colors cursor-pointer"
              >
                Reload Dashboard
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>,
);
