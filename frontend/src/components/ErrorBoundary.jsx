import { Component } from 'react';
import { TriangleAlert } from 'lucide-react';

/** Catches an unexpected crash in any page so the user sees a message, not a blank screen. */
export default class ErrorBoundary extends Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    console.error('Unexpected UI error', error, info);
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }
    return (
      <div className="center-page">
        <div>
          <TriangleAlert size={40} className="error-icon" />
          <h1 className="center-title">Something went wrong</h1>
          <p className="center-text">An unexpected error happened. Reloading the page usually fixes it.</p>
          <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>
            Reload page
          </button>
        </div>
      </div>
    );
  }
}