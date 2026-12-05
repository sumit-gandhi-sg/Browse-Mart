import ProtectedRoute from "./ProtectedRoute";
import { lazyWithRetry } from "../utility/lazyWithRetry";

const BuyNow = lazyWithRetry(() => import("../Component/BuyNow/BuyNow"));
const SuccessPage = lazyWithRetry(() => import("../Component/BuyNow/SuccessPage"));
const Cart = lazyWithRetry(() => import("../Component/Cart/Cart"));
const OrdersContainer = lazyWithRetry(
  () => import("../Component/Order"),
  "OrdersContainer"
);
const HomePage = lazyWithRetry(() => import("../Component/Pages/HomePage"));
const OrderPage = lazyWithRetry(() => import("../Component/Pages/OrderPage"));
const ProductPage = lazyWithRetry(() => import("../Component/Pages/ProductPage"));
const SellerRegistrationPage = lazyWithRetry(() =>
  import("../Component/Pages/SellerRegistrationPage")
);
const ProductsContainer = lazyWithRetry(() =>
  import("../Component/Product/ProductsContainer")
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
