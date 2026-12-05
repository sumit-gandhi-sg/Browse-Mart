// src/routes/sellerRoutes.jsx
import { Navigate } from "react-router-dom";
import ProtectedRoute from "./ProtectedRoute";
import { lazyWithRetry } from "../utility/lazyWithRetry";

const Setting = lazyWithRetry(() => import("../Component/Seller/Setting"));
const Orders = lazyWithRetry(() => import("../Component/Seller/Orders"));
const DashBoard = lazyWithRetry(() => import("../Component/Seller/DashBoard"));
const ProductsPanel = lazyWithRetry(
  () => import("../Component/Seller/ProductsPanel"),
  "ProductsPanel"
);
const AddProductPanel = lazyWithRetry(
  () => import("../Component/Seller/AddProductPanel")
);
const Customers = lazyWithRetry(
  () => import("../Component/Seller/Customers"),
  "Customers"
);
const SellerLayout = lazyWithRetry(
  () => import("../Component/Seller/SellerLayout")
);

const SellerRoutes = {
  path: "/seller",
  element: (
    <ProtectedRoute
      requiredRole="seller"
      redirectPath={(user) =>
        user?.userType === "consumer" ? "/seller-registration" : "/"
      }
    >
      <SellerLayout />
    </ProtectedRoute>
  ),
  children: [
    {
      index: true,
      element: <Navigate to="dashboard" replace />,
    },
    {
      path: "dashboard",
      element: <DashBoard />,
    },
    {
      path: "products",
      element: <ProductsPanel />,
    },
    {
      path: "products/add",
      element: <AddProductPanel />,
    },
    {
      path: "products/edit/:id",
      element: <AddProductPanel />,
    },
    {
      path: "orders",
      element: <Orders />,
    },
    {
      path: "customers",
      element: <Customers />,
    },
    {
      path: "setting",
      element: <Setting />,
    },
    {
      path: "*",
      element: <Navigate to="dashboard" replace />,
    },
  ],
};

export default SellerRoutes;
