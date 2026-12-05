import { isRouteErrorResponse } from "react-router-dom";
import { isChunkLoadError } from "./lazyWithRetry";

let customTransport = null;
const recentReportTimestamps = new Map();
const DEDUPE_WINDOW_MS = 5000;

/**
 * Registers an optional telemetry transport (e.g., Sentry or telemetry API client).
 */
export const setErrorTransport = (transportFn) => {
  customTransport = typeof transportFn === "function" ? transportFn : null;
};

/**
 * Classifies an unknown error into a structured category and user-facing copy.
 */
export const classifyError = (error) => {
  if (isRouteErrorResponse(error)) {
    const status = error.status;
    if (status === 404) {
      return {
        category: "http",
        status,
        title: "Page Not Found",
        message: "The page you are looking for does not exist or has been moved.",
        canRetry: false,
      };
    }
    if (status === 401 || status === 403) {
      return {
        category: "http",
        status,
        title: "Access Denied",
        message: "You do not have permission to view this page.",
        canRetry: false,
      };
    }
    return {
      category: "http",
      status,
      title: `Request Error (${status})`,
      message: error.statusText || "The server encountered an unexpected problem.",
      canRetry: true,
    };
  }

  if (isChunkLoadError(error)) {
    return {
      category: "chunk",
      status: null,
      title: "New Version Available",
      message:
        "A newer version of Browse Mart was deployed. Reload the page to fetch the latest files.",
      canRetry: true,
    };
  }

  if (
    error?.message === "Network Error" ||
    (typeof navigator !== "undefined" && navigator.onLine === false)
  ) {
    return {
      category: "network",
      status: null,
      title: "Connection Problem",
      message: "Please check your internet connection and try again.",
      canRetry: true,
    };
  }

  const httpStatus = error?.response?.status;
  if (typeof httpStatus === "number") {
    return {
      category: "http",
      status: httpStatus,
      title: httpStatus >= 500 ? "Server Error" : "Request Failed",
      message:
        error?.response?.data?.message ||
        "Something went wrong while communicating with the server.",
      canRetry: true,
    };
  }

  return {
    category: "render",
    status: null,
    title: "Something went wrong",
    message:
      error?.message || "An unexpected error occurred while rendering this view.",
    canRetry: true,
  };
};

/**
 * Reports an error with deduplication and contextual metadata.
 */
export const reportError = (error, metadata = {}) => {
  const classified = classifyError(error);
  const path =
    typeof window !== "undefined" ? window.location.pathname : "";
  const dedupeKey = `${classified.category}:${classified.status || ""}:${
    error?.message || classified.title
  }:${metadata.boundary || ""}:${path}`;

  const now = Date.now();
  const lastReported = recentReportTimestamps.get(dedupeKey) || 0;
  if (now - lastReported < DEDUPE_WINDOW_MS) {
    return classified;
  }
  recentReportTimestamps.set(dedupeKey, now);

  if (recentReportTimestamps.size > 100) {
    const oldestKey = recentReportTimestamps.keys().next().value;
    recentReportTimestamps.delete(oldestKey);
  }

  const payload = {
    ...classified,
    boundary: metadata.boundary || "unknown",
    level: metadata.level || "unknown",
    path,
    componentStack: metadata.componentStack || null,
    stack: error?.stack || null,
    timestamp: new Date(now).toISOString(),
  };

  if (import.meta.env.DEV) {
    console.error(`[ErrorBoundary:${payload.boundary}]`, error, payload);
  } else {
    console.error(`[ErrorBoundary:${payload.boundary}] ${payload.message}`);
  }

  if (customTransport) {
    try {
      customTransport(error, payload);
    } catch {
      // Never throw inside error reporting
    }
  }

  return classified;
};

let listenersRegistered = false;

/**
 * Registers global window error & unhandledrejection listeners once.
 */
export const registerGlobalErrorListeners = () => {
  if (listenersRegistered || typeof window === "undefined") return;
  listenersRegistered = true;

  window.addEventListener("error", (event) => {
    if (event?.error) {
      reportError(event.error, {
        boundary: "window.onerror",
        level: "global",
      });
    }
  });

  window.addEventListener("unhandledrejection", (event) => {
    if (event?.reason) {
      reportError(event.reason, {
        boundary: "window.unhandledrejection",
        level: "global",
      });
    }
  });
};
