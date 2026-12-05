import { lazy } from "react";

const RELOAD_FLAG_KEY = "browsemart:chunk-reload";

export const isChunkLoadError = (error) => {
  const message = error?.message || "";
  return (
    error?.name === "ChunkLoadError" ||
    message.includes("Failed to fetch dynamically imported module") ||
    message.includes("Importing a module script failed") ||
    message.includes("error loading dynamically imported module") ||
    message.includes("Unable to preload CSS") ||
    message.includes("Loading chunk")
  );
};

/**
 * Wraps React.lazy imports to recover automatically from stale chunk hashes
 * after a new deployment by triggering a single controlled page reload.
 */
export const lazyWithRetry = (importer, exportName = "default") =>
  lazy(async () => {
    const reloadKey = `${RELOAD_FLAG_KEY}:${window.location.pathname}`;
    try {
      const module = await importer();
      sessionStorage.removeItem(reloadKey);
      return exportName === "default"
        ? module
        : { default: module[exportName] };
    } catch (error) {
      const alreadyRetried = sessionStorage.getItem(reloadKey) === "1";
      if (isChunkLoadError(error) && !alreadyRetried) {
        sessionStorage.setItem(reloadKey, "1");
        window.location.reload();
        return new Promise(() => {});
      }
      throw error;
    }
  });
