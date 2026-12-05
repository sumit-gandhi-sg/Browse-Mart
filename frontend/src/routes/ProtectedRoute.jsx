import { Navigate, useLocation } from "react-router-dom";
import { useUser } from "../Context/userContext";
import { Loader } from "../LIBS";

const ProtectedRoute = ({ requiredRole, redirectPath = "/", children }) => {
  const { userDetail } = useUser();
  const location = useLocation();

  if (userDetail === undefined) {
    return <Loader />;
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
