// frontend/src/components/ErrorBoundary.jsx
import { Component } from 'react';

export default class ErrorBoundary extends Component {
  state = { hasError: false, error: null };

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    // In production, forward to your logger (Sentry, LogRocket, etc.)
    console.error('[ErrorBoundary]', error, info?.componentStack);
  }

  handleReload = () => window.location.reload();

  handleGoHome = () => {
    // Full reload clears the broken state; navigate to / then let the router take over
    window.location.href = '/';
  };

  render() {
    if (!this.state.hasError) return this.props.children;

    const isDev = import.meta.env.DEV;

    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-indigo-50/50 p-6 font-sans">
        <div className="w-full max-w-md bg-white rounded-3xl shadow-[0_8px_30px_rgb(0,0,0,0.06)] border border-slate-100 p-8 sm:p-10 text-center">
          {/* Icon */}
          <div className="w-14 h-14 bg-rose-50 text-rose-600 rounded-2xl flex items-center justify-center mx-auto mb-5 shadow-sm">
            <svg
              className="w-7 h-7"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z"
              />
            </svg>
          </div>

          {/* Text */}
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight mb-2">
            Something went wrong
          </h1>
          <p className="text-sm text-slate-500 mb-6 leading-relaxed">
            We hit an unexpected error. Reloading usually fixes it. If the issue
            persists, please contact support.
          </p>

          {/* Dev-only error details (never shown in production) */}
          {isDev && this.state.error && (
            <div className="text-left bg-slate-50 border border-slate-200 rounded-xl p-4 mb-6 max-h-48 overflow-auto">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">
                Error details (dev only)
              </p>
              <pre className="text-xs text-rose-600 whitespace-pre-wrap break-words font-mono">
                {this.state.error.message}
                {this.state.error.stack && `\n\n${this.state.error.stack}`}
              </pre>
            </div>
          )}

          {/* Actions */}
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <button
              onClick={this.handleReload}
              className="px-5 py-2.5 rounded-xl bg-indigo-600 text-white font-bold text-sm hover:bg-indigo-700 hover:shadow-lg hover:shadow-indigo-500/30 transition-all"
            >
              Reload page
            </button>
            <button
              onClick={this.handleGoHome}
              className="px-5 py-2.5 rounded-xl bg-white border-2 border-slate-200 text-slate-700 font-bold text-sm hover:border-slate-300 hover:bg-slate-50 transition-all"
            >
              Go home
            </button>
          </div>
        </div>
      </div>
    );
  }
}
