import { useCallback, useState } from "react";

/**
 * Escalates an async or event-handler error into the nearest React ErrorBoundary.
 */
export const useAsyncError = () => {
  const [, setError] = useState(null);

  return useCallback((error) => {
    const normalized =
      error instanceof Error
        ? error
        : new Error(typeof error === "string" ? error : "Unexpected async error");
    setError(() => {
      throw normalized;
    });
  }, []);
};
