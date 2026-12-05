import { lazy } from "react";
import ProtectedRoute from "./ProtectedRoute";

const BuyNow = lazy(() => import("../Component/BuyNow/BuyNow"));
const SuccessPage = lazy(() => import("../Component/BuyNow/SuccessPage"));
const Cart = lazy(() => import("../Component/Cart/Cart"));
const OrdersContainer = lazy(() =>
  import("../Component/Order").then((module) => ({
    default: module.OrdersContainer,
  })),
);
const HomePage = lazy(() => import("../Component/Pages/HomePage"));
const OrderPage = lazy(() => import("../Component/Pages/OrderPage"));
const ProductPage = lazy(() => import("../Component/Pages/ProductPage"));
const SellerRegistrationPage = lazy(() =>
  import("../Component/Pages/SellerRegistrationPage"),
);
const ProductsContainer = lazy(() =>
  import("../Component/Product/ProductsContainer"),
);

const ConsumerRoutes = [
  {
    index: true,
    element: <HomePage />,
  },
  {
    path: "/products",
    element: <ProductsContainer />,
  },
  {
    path: "/product/:productId",
    element: <ProductPage />,
  },
  {
    path: "/cart",
    element: (
      <ProtectedRoute>
        <Cart />
      </ProtectedRoute>
    ),
  },
  {
    path: "/product/buy/:productId",
    element: (
      <ProtectedRoute>
        <BuyNow />
      </ProtectedRoute>
    ),
  },
  {
    path: "/checkout",
    element: (
      <ProtectedRoute>
        <BuyNow />
      </ProtectedRoute>
    ),
  },
  {
    path: "/order-success",
    element: (
      <ProtectedRoute>
        <SuccessPage />
      </ProtectedRoute>
    ),
  },
  {
    path: "/orders",
    element: (
      <ProtectedRoute>
        <OrdersContainer />
      </ProtectedRoute>
    ),
  },
  {
    path: "/order/:orderId",
    element: (
      <ProtectedRoute>
        <OrderPage />
      </ProtectedRoute>
    ),
  },
  {
    path: "/seller-registration",
    element: (
      <ProtectedRoute
        requiredRole={"consumer"}
        redirectPath={(user) => (user?.userType === "seller" ? "/seller" : "/")}
      >
        <SellerRegistrationPage />
      </ProtectedRoute>
    ),
  },
];

export default ConsumerRoutes;
