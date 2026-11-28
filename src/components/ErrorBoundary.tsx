import React from 'react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected application error occurred.',
    };
  }

  override render() {
    if (this.state.hasError) {
      let friendly = this.state.message;
      try {
        const parsed = JSON.parse(this.state.message) as { error?: string; operationType?: string; path?: string };
        if (parsed && parsed.error) {
          friendly = `Firestore ${parsed.operationType ?? 'operation'} failed (${parsed.path ?? 'unknown path'}): ${parsed.error}`;
        }
      } catch {
        // Non-JSON error message
      }

      return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#11161d] p-6 text-[#f4f1ea]">
          <div className="w-full max-w-md rounded-xl border border-[#f4f1ea]/15 bg-[#181f29] p-6 shadow-2xl">
            <h1 className="font-display text-xl font-bold text-[#f59e0b]">
              Something went wrong
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[#f4f1ea]/80">
              {friendly}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 inline-flex items-center justify-center rounded-lg bg-[#2dd4bf] px-4 py-2 text-sm font-semibold text-[#0b1218] transition-transform active:scale-95"
            >
              Reload Studio
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
