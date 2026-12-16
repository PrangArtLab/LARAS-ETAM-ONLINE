import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
  isFirestorePermError: boolean;
}

export class FirebaseErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = {
      hasError: false,
      message: '',
      isFirestorePermError: false,
    };
  }

  static getDerivedStateFromError(error: unknown): State {
    const rawMsg = error instanceof Error ? error.message : String(error ?? 'Galat tidak diketahui');
    let parsedMsg = rawMsg;
    let isPerm = false;
    try {
      const parsed = JSON.parse(rawMsg) as {
        error?: string;
        operationType?: string;
        path?: string;
      };
      if (parsed && typeof parsed.error === 'string') {
        isPerm = parsed.error.toLowerCase().includes('permission') || Boolean(parsed.operationType);
        parsedMsg = `${parsed.error}${parsed.path ? ` (${parsed.path})` : ''}`;
      }
    } catch {
      isPerm = rawMsg.toLowerCase().includes('missing or insufficient permissions');
    }
    return {
      hasError: true,
      message: parsedMsg,
      isFirestorePermError: isPerm,
    };
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-[#F5F7FA] dark:bg-[#050a14] text-[#0F172A] dark:text-[#f1f5fb]">
        <div className="max-w-md w-full rounded-xl border border-[#E2E6EE] dark:border-[#1f355e] bg-white dark:bg-[#091224] p-6 shadow-lg space-y-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-6 h-6 text-[#DC2626] dark:text-[#F08A80] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h1 className="text-base font-bold font-display">
                {this.state.isFirestorePermError
                  ? 'Akses Cloud Memerlukan Verifikasi Akun'
                  : 'Terjadi Gangguan Aplikasi'}
              </h1>
              <p className="text-xs text-[#526075] dark:text-[#9eb0ce] leading-relaxed">
                {this.state.isFirestorePermError
                  ? 'Pastikan akun Google atau email Anda sudah masuk dan terverifikasi sebelum membuka ruang studio Anda.'
                  : 'Aplikasi mengalami galat tak terduga. Data proyek lokal Anda tetap aman di penyimpanan peramban.'}
              </p>
            </div>
          </div>
          <div className="rounded-lg bg-[#EEF1F6] dark:bg-[#0f1c36] px-3 py-2 text-[11px] font-mono-tabular break-words text-[#526075] dark:text-[#9eb0ce]">
            {this.state.message}
          </div>
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#18181B] dark:bg-[#d4af37] text-white dark:text-[#050a14] text-xs font-semibold hover:opacity-90"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Muat Ulang Aplikasi</span>
            </button>
          </div>
        </div>
      </div>
    );
  }
}
