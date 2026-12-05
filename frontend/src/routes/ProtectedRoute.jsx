import { Navigate, useLocation } from "react-router-dom";
import { useUser } from "../Context/userContext";
import { useAuth } from "../Context/authContext";
import { useTheme } from "../Context/themeContext";
import { Button, Loader } from "../LIBS";

const ProtectedRoute = ({ requiredRole, redirectPath = "/", children }) => {
  const { userDetail, profileError, retryProfileFetch } = useUser();
  const { authToken } = useAuth();
  const { theme } = useTheme();
  const location = useLocation();
  const isDark = theme === "dark";

  if (authToken && profileError) {
    return (
      <div
        className={`min-h-[70vh] flex flex-col items-center justify-center gap-4 px-4 text-center ${
          isDark ? "bg-gray-900 text-white" : "bg-slate-50 text-gray-900"
        }`}
      >
        <h2 className="text-xl font-bold font-roboto">Unable to verify your session</h2>
        <p className={`max-w-md text-sm ${isDark ? "text-gray-400" : "text-gray-600"}`}>
          {profileError}
        </p>
        <Button
          btntext="Retry"
          onClick={retryProfileFetch}
          className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
        />
      </div>
    );
  }

  if (!authToken) {
    const redirect = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/login?redirect=${redirect}`} replace />;
  }

  // A prior logout leaves userDetail as null. After a new login, wait for the
  // profile request to replace it before deciding whether the role can access
  // this route; otherwise the old null can send the user back to login.
  if (userDetail === undefined || (requiredRole && userDetail === null)) {
    return requiredRole ? <Loader /> : children;
  }
  if (!userDetail) {
    const redirect = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/login?redirect=${redirect}`} replace />;
  }

  if (requiredRole && userDetail.userType !== requiredRole) {
    const target =
      typeof redirectPath === "function"
        ? redirectPath(userDetail)
        : redirectPath || "/";
    return <Navigate to={target} replace />;
  }

  return children;
};

export default ProtectedRoute;
