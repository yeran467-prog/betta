import { Component, type ErrorInfo, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class AppErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error.message || 'Terjadi kesalahan saat membuka game.' };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Betta Fight Arena error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full w-full items-center justify-center bg-[#040d1a] p-6 text-center text-[#e6f3ff]">
          <div className="max-w-sm rounded-2xl border border-cyan-400/35 bg-[#07182e] p-6">
            <h1 className="text-lg font-bold text-amber-300">BETTA FIGHT ARENA</h1>
            <p className="mt-2 text-xs text-cyan-100/80">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-4 min-h-[42px] rounded-xl bg-amber-500 px-5 text-xs font-bold text-[#051120]"
            >
              Muat Ulang Game
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById('root')!).render(
  <AppErrorBoundary>
    <App />
  </AppErrorBoundary>,
);
