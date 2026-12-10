import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-gradient-to-br from-teal-50 via-white to-amber-50">
          <div className="max-w-md w-full rounded-2xl bg-white/95 border border-rose-200 p-6 shadow-xl">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-rose-100 to-amber-100 text-rose-600 flex items-center justify-center mb-4">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h2 className="text-lg font-bold text-slate-900">ເກີດຂໍ້ຜິດພາດໃນລະບົບ</h2>
            <p className="mt-2 text-sm text-slate-600 break-words">
              {this.state.message || 'ກະລຸນາໂຫຼດໜ້າຈໍຄືນໃໝ່ ເພື່ອເຊື່ອມຕໍ່ຂໍ້ມູນອີກຄັ້ງ.'}
            </p>
            <button
              onClick={() => window.location.reload()}
              className="mt-5 w-full h-11 rounded-xl btn-gradient-primary font-semibold text-sm flex items-center justify-center gap-2"
            >
              <RotateCcw className="w-4 h-4" />
              ໂຫຼດໜ້າໃໝ່
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
