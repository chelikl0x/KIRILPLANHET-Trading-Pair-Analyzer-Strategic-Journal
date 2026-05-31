import React, { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
  componentName?: string;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends React.Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.log(`ErrorBoundary caught an error in ${this.props.componentName || 'Component'}:`, error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }
      return (
        <div className="p-4 rounded border border-border-grid bg-background-panel text-text-muted text-xs font-mono flex flex-col gap-2">
          <span className="text-rose-400 font-semibold">⚠️ {this.props.componentName || 'Component'} is temporarily unavailable.</span>
          <span className="text-[10px] opacity-75">Cross-origin widgets may fail if connection or frame context is blocked.</span>
        </div>
      );
    }

    return this.props.children;
  }
}
