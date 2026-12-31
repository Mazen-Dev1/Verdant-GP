import React from 'react';
import { RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error): void {
    console.error('UI ErrorBoundary caught:', error);
  }

  render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <div className="flex h-dvh w-screen flex-col items-center justify-center bg-[#070d11] p-6 text-center text-[#f4f8f3]">
          <h1 className="font-display text-2xl font-bold">Verdant GP</h1>
          <p className="mt-2 max-w-md text-sm text-[#c8ded0]/75">
            {this.state.message}
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-5 flex h-11 items-center gap-2 rounded-xl bg-emerald-400 px-6 text-sm font-bold text-[#04130c] hover:bg-emerald-300 cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Reload</span>
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
