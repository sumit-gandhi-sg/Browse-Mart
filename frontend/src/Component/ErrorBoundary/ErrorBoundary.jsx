import { Component } from "react";
import ErrorFallback from "./ErrorFallback";
import { reportError } from "../../utility/errorReporter";

const areResetKeysEqual = (prevKeys = [], nextKeys = []) => {
  if (prevKeys === nextKeys) return true;
  if (!Array.isArray(prevKeys) || !Array.isArray(nextKeys)) return false;
  if (prevKeys.length !== nextKeys.length) return false;
  for (let i = 0; i < prevKeys.length; i++) {
    if (!Object.is(prevKeys[i], nextKeys[i])) return false;
  }
  return true;
};

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
    };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      error,
    };
  }

  componentDidCatch(error, errorInfo) {
    reportError(error, {
      boundary: this.props.name || `ErrorBoundary(${this.props.level || "page"})`,
      level: this.props.level || "page",
      componentStack: errorInfo?.componentStack || null,
    });

    if (typeof this.props.onError === "function") {
      this.props.onError(error, errorInfo);
    }
  }

  componentDidUpdate(prevProps) {
    if (
      this.state.hasError &&
      !areResetKeysEqual(prevProps.resetKeys, this.props.resetKeys)
    ) {
      this.resetErrorBoundary();
    }
  }

  resetErrorBoundary = () => {
    if (typeof this.props.onReset === "function") {
      this.props.onReset();
    }
    this.setState({
      hasError: false,
      error: null,
    });
  };

  render() {
    const { hasError, error } = this.state;
    const { fallback, fallbackRender, level = "page", children } = this.props;

    if (hasError) {
      if (typeof fallbackRender === "function") {
        return fallbackRender({
          error,
          resetErrorBoundary: this.resetErrorBoundary,
        });
      }
      if (fallback !== undefined) {
        return fallback;
      }
      return (
        <ErrorFallback
          error={error}
          level={level}
          resetErrorBoundary={this.resetErrorBoundary}
        />
      );
    }

    return children;
  }
}

export default ErrorBoundary;
