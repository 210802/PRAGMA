import React from 'react';

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    console.error('[ErrorBoundary] Render error:', error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{
          minHeight: '100vh', background: '#0A0A0F', color: '#fff',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontFamily: 'system-ui, sans-serif', padding: 32, textAlign: 'center',
        }}>
          <div>
            <div style={{ fontSize: 14, color: '#8A8A99', marginBottom: 12 }}>PRAGMA</div>
            <div style={{ fontSize: 20, fontWeight: 500, marginBottom: 8 }}>Something went wrong</div>
            <div style={{ fontSize: 13, color: '#8A8A99', marginBottom: 24 }}>Please refresh the page.</div>
            <button
              onClick={() => window.location.reload()}
              style={{
                padding: '10px 24px', background: 'rgba(255,255,255,0.08)',
                border: '0.5px solid rgba(255,255,255,0.12)', borderRadius: 8,
                color: '#fff', fontSize: 13, cursor: 'pointer',
              }}
            >
              Refresh
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
