import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, errorMessage: error?.message || 'Unexpected error' };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      let friendly = this.state.errorMessage;
      try {
        const parsed = JSON.parse(this.state.errorMessage) as { error?: string; path?: string };
        if (parsed.error) {
          friendly = `${parsed.error}${parsed.path ? ` (${parsed.path})` : ''}`;
        }
      } catch {
        // Keep plain error message
      }

      return (
        <div className="min-h-screen bg-[#F5F8F9] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-[#C7D4D8] rounded-xl p-6 text-center">
            <div className="w-12 h-12 rounded-full bg-[#FCDAD9] text-[#9E2A2B] flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h1 className="text-lg font-semibold text-[#142024] mb-2">Hitilafu imetokea / Error</h1>
            <p className="text-sm text-[#526369] mb-5 break-words">{friendly}</p>
            <button
              onClick={() => window.location.reload()}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#0F4C5C] text-white text-sm font-medium hover:bg-[#0B3A46] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Pakia upya / Reload
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
