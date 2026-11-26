import React from 'react';
import { TRANSLATIONS } from '../i18n/translations';
import type { Language } from '../types';

interface Props {
  lang: Language;
  children: React.ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    let readable = error.message;
    try {
      const parsed = JSON.parse(error.message);
      if (parsed && typeof parsed.error === 'string') {
        readable = `${parsed.error}${parsed.path ? ` (${parsed.path})` : ''}`;
      }
    } catch {
      // Plain error message
    }
    return { hasError: true, message: readable };
  }

  override componentDidCatch(error: Error): void {
    console.error('Patro workspace boundary caught error:', error);
  }

  override render() {
    if (this.state.hasError) {
      const t = TRANSLATIONS[this.props.lang];
      return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-slate-200 rounded-xl p-6">
            <h1 className="text-lg font-semibold text-slate-900">{t.errorTitle}</h1>
            <p className="mt-2 text-sm text-slate-600 break-words">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 px-4 py-2 text-sm font-medium text-white bg-[#0F4C81] hover:bg-[#0B3A63] rounded-lg transition-colors whitespace-nowrap"
            >
              {t.errorReload}
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
