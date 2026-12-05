import "./App.css";
import { Suspense, useEffect } from "react";
import { createBrowserRouter, RouterProvider, Navigate } from "react-router-dom";
import axios from "axios";
import { useCart } from "../../Context/cartContext";
import { useAuth } from "../../Context/authContext";
import { useUser } from "../../Context/userContext";
import { useTheme } from "../../Context/themeContext";
import { ConsumerRoutes, SellerRoutes, AdminRoutes, ProtectedRoute } from "../../routes";
import { lazyWithRetry } from "../../utility/lazyWithRetry";
import RouteErrorBoundary from "./RouteErrorBoundary";

import AppLayout from "../AppLayout/AppLayout";

const Login = lazyWithRetry(() => import("../Pages/Login"));
const RegisterPage = lazyWithRetry(() => import("../Pages/RegisterPage"));
const ForgetPasswordPage = lazyWithRetry(() => import("../Pages/ForgetPasswordPage"));
const GoogleCallback = lazyWithRetry(() => import("../Pages/GoogleCallback"));
const PasskeyRecoveryPage = lazyWithRetry(() => import("../Pages/PasskeyRecoveryPage"));
const PasskeyCancelRecoveryPage = lazyWithRetry(() =>
  import("../Pages/PasskeyCancelRecoveryPage")
);
const Profile1 = lazyWithRetry(() => import("../Profile/profile1"));
const ProfileOverviewPage = lazyWithRetry(
  () => import("../Profile/profile1"),
  "ProfileOverviewPage"
);
const ProfileSecurityPage = lazyWithRetry(
  () => import("../Profile/profile1"),
  "ProfileSecurityPage"
);
const OrdersContainer = lazyWithRetry(() => import("../Order/OrdersContainer"));
const WishListContainer = lazyWithRetry(
  () => import("../Profile/WishListContainer")
);

const SERVER_URL = import.meta.env.VITE_SERVER_URL;

if (typeof String.prototype.toCapitalize !== "function") {
  Object.defineProperty(String.prototype, "toCapitalize", {
    value: function () {
      if (this.length === 0) return "";
      const words = this.split(" ");
      for (let i = 0; i < words.length; i++) {
        words[i] = words[i].charAt(0).toUpperCase() + words[i].slice(1);
      }
      return words.join(" ");
    },
    configurable: true,
    writable: true,
  });
}

// Global Security Interceptor
axios.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 403) {
      const message = error.response.data?.message || "";
      if (message.includes("suspended")) {
        localStorage.removeItem("AuthToken");
        if (!window.location.pathname.startsWith("/login")) {
          window.location.href = `/login?error=${encodeURIComponent(message)}`;
        }
      }
    }
    return Promise.reject(error);
  }
);

const router = createBrowserRouter([
  {
    path: "/login",
    element: <Login />,
    errorElement: <RouteErrorBoundary />,
  },
  {
    path: "/register",
    element: <RegisterPage />,
    errorElement: <RouteErrorBoundary />,
  },
  {
    path: "/forget-password",
    element: <ForgetPasswordPage />,
    errorElement: <RouteErrorBoundary />,
  },
  {
    path: "/recover-passkey",
    element: <PasskeyRecoveryPage />,
    errorElement: <RouteErrorBoundary />,
  },
  {
    path: "/recover-passkey/cancel/:cancelToken",
    element: <PasskeyCancelRecoveryPage />,
    errorElement: <RouteErrorBoundary />,
  },
  {
    path: "/oauth/callback",
    element: <GoogleCallback />,
    errorElement: <RouteErrorBoundary />,
  },
  {
    path: "/",
    element: <AppLayout />,
    errorElement: <RouteErrorBoundary />,
    children: [
      ...ConsumerRoutes,
      SellerRoutes,
      AdminRoutes,
      {
        path: "/profile",
        element: (
          <ProtectedRoute
            requiredRole="consumer"
            redirectPath={(user) => {
              if (user?.userType === "seller") return "/seller/dashboard";
              if (user?.userType === "admin") return "/admin";
              return "/";
            }}
          >
            <Profile1 />
          </ProtectedRoute>
        ),
        children: [
          {
            index: true,
            element: <Navigate to="overview" replace />,
          },
          {
            path: "overview",
            element: <ProfileOverviewPage />,
          },
          {
            path: "security",
            element: <ProfileSecurityPage />,
          },
          {
            path: "orders",
            element: <OrdersContainer embedded={true} />,
          },
          {
            path: "wishlist",
            element: <WishListContainer />,
          },
          {
            path: "*",
            element: <Navigate to="/profile/overview" replace />,
          },
        ],
      },
      {
        path: "*",
        element: <Navigate to="/" replace />,
      },
    ],
  },
]);

const App = () => {
  const { setUserDetail, setProfileError, profileRetryCount } = useUser();
  const { setCartCount } = useCart();
  const { authToken, setAuthToken } = useAuth();
  const { theme } = useTheme();

  const getUserDetail = async () => {
    try {
      setProfileError(null);
      const response = await axios({
        method: "POST",
        url: `${SERVER_URL}/api/user/profile`,
        headers: {
          "Content-type": "application/json; charset=UTF-8",
          Authorization: `Bearer ${authToken}`,
        },
      });

      const { data } = response;
      setUserDetail(data?.userDetail || null);
      setCartCount(data?.userDetail?.cartCount ?? 0);
    } catch (error) {
      const message = error?.response?.data?.message || error?.message || "Failed to load profile.";
      const status = error?.response?.status;
      if (status === 401 || status === 403 || status === 404) {
        localStorage.removeItem("AuthToken");
        setAuthToken(null);
        setCartCount(0);
        setUserDetail(null);
        setProfileError(null);
      } else {
        setProfileError(message);
      }
    }
  };

  useEffect(() => {
    if (authToken) {
      getUserDetail();
    } else {
      setUserDetail(null);
      setProfileError(null);
      setCartCount(0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authToken, profileRetryCount]);

  return (
    <Suspense
      fallback={
        <div
          className={`app-route-loader ${
            theme === "dark" ? "bg-gray-900" : "bg-white"
          } flex items-center justify-center`}
        >
          <div
            className={`animate-spin rounded-full h-12 w-12 border-4 ${
              theme === "dark"
                ? "border-gray-700 border-t-white"
                : "border-gray-300 border-t-gray-900"
            }`}
          ></div>
        </div>
      }
    >
      <RouterProvider router={router} />
    </Suspense>
  );
};

export default App;
