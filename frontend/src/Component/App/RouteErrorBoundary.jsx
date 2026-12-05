import { useEffect } from "react";
import { useRouteError } from "react-router-dom";
import ErrorFallback from "../ErrorBoundary/ErrorFallback";
import { reportError } from "../../utility/errorReporter";

const RouteErrorBoundary = () => {
  const error = useRouteError();

  useEffect(() => {
    if (error) {
      reportError(error, {
        boundary: "RouteErrorBoundary",
        level: "page",
      });
    }
  }, [error]);

  return (
    <ErrorFallback
      error={error}
      level="page"
    />
  );
};

export default RouteErrorBoundary;
