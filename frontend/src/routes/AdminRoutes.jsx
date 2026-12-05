import { Navigate } from "react-router-dom";
import ProtectedRoute from "./ProtectedRoute";
import { lazyWithRetry } from "../utility/lazyWithRetry";

const AdminLayout = lazyWithRetry(() => import("../Component/Admin/AdminLayout"));
const AdminDashboard = lazyWithRetry(() =>
  import("../Component/Admin/Dashboard/AdminDashboard")
);
const UserManagement = lazyWithRetry(() =>
  import("../Component/Admin/UserManagement/UserManagement")
);
const AdminProductList = lazyWithRetry(() =>
  import("../Component/Admin/ProductManagement/AdminProductList")
);
const CategoryManagement = lazyWithRetry(() =>
  import("../Component/Admin/CategoryManagement/CategoryManagement")
);
const NewsletterManagement = lazyWithRetry(() =>
  import("../Component/Admin/NewsletterManagement/NewsletterManagement")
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
