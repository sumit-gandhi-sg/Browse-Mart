import { useRouteError } from "react-router-dom";
import { useTheme } from "../../Context/themeContext";
import { isChunkLoadError } from "../../utility/lazyWithRetry";

const RouteErrorBoundary = () => {
  const error = useRouteError();
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const isChunkError = isChunkLoadError(error);

  const handleReload = () => {
    try {
      sessionStorage.removeItem(
        `browsemart:chunk-reload:${window.location.pathname}`
      );
    } catch {
      // Ignore sessionStorage errors
    }
    window.location.reload();
  };

  return (
    <div
      className={`flex min-h-screen flex-col items-center justify-center p-6 text-center transition-colors duration-300 ${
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
        <h1 className="font-roboto text-2xl font-bold">
          {isChunkError ? "New Version Available" : "Something went wrong"}
        </h1>
        <p
          className={`mt-3 text-sm leading-6 ${
            isDark ? "text-gray-400" : "text-gray-600"
          }`}
        >
          {isChunkError
            ? "A newer version of Browse Mart was deployed. Reload the page to load the latest files."
            : error?.message || "An unexpected error occurred while loading this page."}
        </p>

        <div className="mt-6 flex flex-col gap-3 small-device:flex-row small-device:justify-center">
          <button
            type="button"
            onClick={handleReload}
            className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
          >
            Reload Page
          </button>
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
        </div>
      </div>
    </div>
  );
};

export default RouteErrorBoundary;
