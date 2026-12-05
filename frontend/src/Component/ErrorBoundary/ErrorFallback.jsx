import { useState } from "react";
import { classifyError } from "../../utility/errorReporter";

const getSafeTheme = () => {
  if (typeof document !== "undefined" && document.documentElement.classList.contains("dark")) {
    return "dark";
  }
  try {
    return localStorage.getItem("theme") === "dark" ? "dark" : "light";
  } catch {
    return "light";
  }
};

const ErrorFallback = ({
  error,
  level = "page",
  resetErrorBoundary,
}) => {
  const [showDetails, setShowDetails] = useState(false);
  const isDark = getSafeTheme() === "dark";
  const info = classifyError(error);
  const isChunk = info.category === "chunk";

  const handleReload = () => {
    try {
      sessionStorage.removeItem(
        `browsemart:chunk-reload:${window.location.pathname}`
      );
      sessionStorage.removeItem(
        `browsemart:preload-reload:${window.location.pathname}`
      );
    } catch {
      // Ignore storage failures
    }
    window.location.reload();
  };

  if (level === "section") {
    return (
      <div
        role="alert"
        className={`rounded-2xl border p-5 text-left transition-colors ${
          isDark
            ? "border-red-900/50 bg-gray-900 text-white"
            : "border-red-200 bg-red-50/60 text-gray-900"
        }`}
      >
        <div className="flex flex-col gap-3 small-device:flex-row small-device:items-center small-device:justify-between">
          <div>
            <p className="font-roboto text-sm font-bold">{info.title}</p>
            <p
              className={`mt-1 text-xs ${
                isDark ? "text-gray-400" : "text-gray-600"
              }`}
            >
              {info.message}
            </p>
          </div>
          {resetErrorBoundary ? (
            <button
              type="button"
              onClick={resetErrorBoundary}
              className="shrink-0 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700"
            >
              Try Again
            </button>
          ) : null}
        </div>
      </div>
    );
  }

  const containerHeight =
    level === "app" ? "min-h-screen" : "min-h-[65vh]";

  return (
    <div
      role="alert"
      className={`flex ${containerHeight} w-full flex-col items-center justify-center p-6 text-center transition-colors duration-300 ${
        isDark ? "bg-gray-950 text-white" : "bg-slate-50 text-gray-900"
      }`}
    >
      <div
        className={`w-full max-w-md rounded-3xl border p-8 shadow-xl ${
          isDark
            ? "border-gray-800 bg-gray-900"
            : "border-gray-200 bg-white"
        }`}
      >
        <h1 className="font-roboto text-2xl font-bold">{info.title}</h1>
        <p
          className={`mt-3 text-sm leading-6 ${
            isDark ? "text-gray-400" : "text-gray-600"
          }`}
        >
          {info.message}
        </p>

        <div className="mt-6 flex flex-col gap-3 small-device:flex-row small-device:justify-center">
          {isChunk || !resetErrorBoundary ? (
            <button
              type="button"
              onClick={handleReload}
              className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
            >
              Reload Page
            </button>
          ) : (
            <button
              type="button"
              onClick={resetErrorBoundary}
              className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
            >
              Try Again
            </button>
          )}

          {level !== "section" && (
            <a
              href="/"
              className={`rounded-xl border px-5 py-2.5 text-sm font-semibold transition ${
                isDark
                  ? "border-gray-700 text-gray-200 hover:bg-gray-800"
                  : "border-gray-300 text-gray-700 hover:bg-gray-100"
              }`}
            >
              Go to Homepage
            </a>
          )}
        </div>

        {import.meta.env.DEV && error?.stack && (
          <div className="mt-5 text-left">
            <button
              type="button"
              onClick={() => setShowDetails((prev) => !prev)}
              className="text-xs font-semibold text-indigo-500 hover:underline"
            >
              {showDetails ? "Hide" : "Show"} technical details
            </button>
            {showDetails && (
              <pre
                className={`mt-2 max-h-48 overflow-auto rounded-xl p-3 text-[11px] leading-relaxed ${
                  isDark
                    ? "bg-gray-950 text-red-300"
                    : "bg-gray-100 text-red-700"
                }`}
              >
                {error.stack}
              </pre>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default ErrorFallback;
