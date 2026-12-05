import { lazy } from "react";
import { Navigate } from "react-router-dom";
import ProtectedRoute from "./ProtectedRoute";

const AdminLayout = lazy(() => import("../Component/Admin/AdminLayout"));
const AdminDashboard = lazy(() =>
  import("../Component/Admin/Dashboard/AdminDashboard"),
);
const UserManagement = lazy(() =>
  import("../Component/Admin/UserManagement/UserManagement"),
);
const AdminProductList = lazy(() =>
  import("../Component/Admin/ProductManagement/AdminProductList"),
);
const CategoryManagement = lazy(() =>
  import("../Component/Admin/CategoryManagement/CategoryManagement"),
);
const NewsletterManagement = lazy(() =>
  import("../Component/Admin/NewsletterManagement/NewsletterManagement"),
);

const AdminRoutes = {
  path: "/admin",
  element: (
    <ProtectedRoute requiredRole="admin" redirectPath="/">
      <AdminLayout />
    </ProtectedRoute>
  ),
  children: [
    {
      index: true,
      element: <AdminDashboard />,
    },
    {
      path: "users",
      element: <UserManagement />,
    },
    {
      path: "products",
      element: <AdminProductList />,
    },
    {
        path: "categories",
        element: <CategoryManagement />,
    },
    {
      path: "newsletter",
      element: <NewsletterManagement />,
    },
    {
      path: "*",
      element: <Navigate to="/admin" replace />,
    },
  ],
};

export default AdminRoutes;
