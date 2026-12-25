import { Component, type ErrorInfo, type ReactNode } from 'react';
import { RotateCcw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = { hasError: false };

  public static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error('KodLingo runtime error:', error, errorInfo);
  }

  private handleReload = (): void => {
    this.setState({ hasError: false });
    window.location.reload();
  };

  public render(): ReactNode {
    if (this.state.hasError) {
      return (
        <main className="flex min-h-screen items-center justify-center bg-[#071521] px-5 text-[#F1F5F9]">
          <div className="w-full max-w-md rounded-2xl border border-[#1D394D] bg-[#0C1C29] p-6 text-center">
            <h1 className="font-display text-xl font-bold text-[#F1F5F9]">
              Beklenmeyen bir hata oluştu
            </h1>
            <p className="mt-2 text-sm text-[#94A3B8]">
              İlerlemen tarayıcı ve hesap üzerinde korunuyor. Sayfayı yenileyerek kaldığın yerden devam edebilirsin.
            </p>
            <button
              type="button"
              onClick={this.handleReload}
              className="mt-5 inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-[#052E16] transition-colors hover:bg-emerald-400"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Sayfayı Yenile</span>
            </button>
          </div>
        </main>
      );
    }

    return this.props.children;
  }
}
