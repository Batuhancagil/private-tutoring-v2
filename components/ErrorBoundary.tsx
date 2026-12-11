'use client';

import React, { Component, ErrorInfo, ReactNode } from 'react';
import { logError } from '@/lib/error-logger';
import { Button } from '@/components/ui/button';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

/**
 * React Error Boundary component
 * Catches client-side React errors and displays user-friendly error message
 */
export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
    };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      error,
    };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    // Log error with context
    logError(
      'ErrorBoundary',
      'React error caught by error boundary',
      error,
      {
        timestamp: new Date().toISOString(),
      }
    );

    // Report to Sentry when monitoring is configured (no-op otherwise)
    if (process.env.NEXT_PUBLIC_SENTRY_DSN) {
      import('@sentry/nextjs')
        .then((Sentry) =>
          Sentry.captureException(error, { extra: { componentStack: errorInfo.componentStack } })
        )
        .catch(() => {});
    }

    // Log component stack
    if (process.env.NODE_ENV !== 'production') {
      console.error('Error Boundary - Component Stack:', errorInfo.componentStack);
    }
  }

  render() {
    if (this.state.hasError) {
      // Custom fallback UI if provided
      if (this.props.fallback) {
        return this.props.fallback;
      }

      // Default fallback UI
      return (
        <div className="min-h-screen flex items-center justify-center bg-muted/50 px-4">
          <div className="max-w-md w-full bg-card shadow-lg rounded-xl p-6">
            <div className="flex items-center justify-center w-12 h-12 mx-auto bg-red-100 rounded-full mb-4">
              <svg
                className="w-6 h-6 text-red-600"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                />
              </svg>
            </div>
            <h2 className="text-xl font-semibold text-foreground text-center mb-2">
              Bir şeyler ters gitti
            </h2>
            <p className="text-muted-foreground text-center mb-6">
              Beklenmeyen bir hata oluştu. Lütfen sayfayı yenileyin.
            </p>
            <div className="flex gap-3">
              <Button className="flex-1" onClick={() => window.location.reload()}>
                Sayfayı Yenile
              </Button>
              <Button
                variant="secondary"
                className="flex-1"
                onClick={() => {
                  this.setState({ hasError: false, error: null });
                }}
              >
                Tekrar Dene
              </Button>
            </div>
            {process.env.NODE_ENV !== 'production' && this.state.error && (
              <details className="mt-4 p-4 bg-muted/50 rounded-md">
                <summary className="cursor-pointer text-sm font-medium text-foreground/80 mb-2">
                  Hata Ayrıntıları (Yalnızca Geliştirme)
                </summary>
                <pre className="text-xs text-muted-foreground overflow-auto">
                  {this.state.error.toString()}
                  {this.state.error.stack && `\n\n${this.state.error.stack}`}
                </pre>
              </details>
            )}
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

