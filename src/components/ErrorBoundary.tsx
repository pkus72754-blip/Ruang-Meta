import React from 'react';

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

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    return {
      hasError: true,
      message:
        error instanceof Error
          ? error.message
          : 'Terjadi kesalahan saat memuat tampilan aplikasi.',
    };
  }

  componentDidCatch(error: unknown) {
    console.error('Ruang Meta render error:', error);
  }

  private handleResetAndReload = () => {
    try {
      const keysToRemove: string[] = [];
      for (let i = 0; i < localStorage.length; i += 1) {
        const key = localStorage.key(i);
        if (key && key.startsWith('kbm_')) {
          keysToRemove.push(key);
        }
      }
      keysToRemove.forEach((k) => localStorage.removeItem(k));
    } catch {
      // Ignore storage restrictions
    }
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen w-full flex items-center justify-center p-6 bg-slate-950 text-slate-100">
          <div className="w-full max-w-md rounded-2xl bg-slate-900 border border-white/15 shadow-2xl p-6 space-y-4 text-center">
            <h1 className="text-xl font-extrabold text-white">
              Ruang Meta Perlu Dimuat Ulang
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed">
              Aplikasi mendeteksi data lokal lama atau gangguan tampilan sementara.
              Silakan muat ulang halaman atau bersihkan cache lokal.
            </p>
            {this.state.message && (
              <p className="text-xs font-mono text-rose-300 bg-rose-500/10 border border-rose-500/25 rounded-lg px-3 py-2 break-words">
                {this.state.message}
              </p>
            )}
            <div className="flex flex-col sm:flex-row gap-2.5 pt-2 justify-center">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="px-4 py-2.5 rounded-xl text-xs font-bold bg-sky-500 hover:bg-sky-400 text-slate-950 cursor-pointer"
              >
                Muat Ulang Halaman
              </button>
              <button
                type="button"
                onClick={this.handleResetAndReload}
                className="px-4 py-2.5 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-amber-300 border border-amber-400/35 cursor-pointer"
              >
                Reset Cache Lokal &amp; Muat Ulang
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
