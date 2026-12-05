import axios from "axios";
import React, { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { FiChevronLeft, FiChevronRight, FiPackage, FiShoppingBag } from "react-icons/fi";
import { Button, ServerError } from "../../LIBS";
import { OrdersSkeleton } from "../Common/ConsumerSkeletons";
import OrderCard from "./OrderCard";
import { useTheme } from "../../Context/themeContext";
import { useAuth } from "../../Context/authContext";
import { useUser } from "../../Context/userContext";
const SERVER_URL = import.meta.env.VITE_SERVER_URL;
const OrdersContainer = ({ embedded = false }) => {
  const [ordersArr, setOrdersArr] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [orderCount, setOrderCount] = useState(0);
  const [orderRange, setOrderRange] = useState({});
  const [isOrdersFetching, setIsOrdersFetching] = useState(false);
  const [error, setError] = useState(null);
  const navigate = useNavigate();
  const location = useLocation();
  const { theme } = useTheme();
  const { authToken } = useAuth();
  const { userDetail } = useUser();
  const visiblePages = Array.from(
    { length: totalPages },
    (_, index) => index + 1,
  )
    .filter((page) => page >= Math.max(1, currentPage - 1))
    .filter((page) => page <= Math.min(totalPages, currentPage + 1));

  const getAllOrders = () => {
    setError(null);
    setIsOrdersFetching(true);
    axios({
      method: "POST",
      url: `${SERVER_URL}/api/order/get-all-order`,
      headers: {
        "Content-type": "application/json; charset=UTF-8",
        Authorization: `Bearer ${authToken}`,
      },
      params: { page: currentPage },
      data: { userId: userDetail?.id },
    })
      .then((response) => {
        const { data, status } = response;
        if (status === 200) {
          setOrdersArr(data?.ordersArr || []);
          setTotalPages(data?.totalPages || 1);
          setOrderCount(data?.totalOrders || 0);
          setOrderRange({
            startOrderIndex: data?.startOrderIndex || 0,
            endOrderIndex: data?.endOrderIndex || 0,
          });
        }
      })
      .catch((error) => {
        const { data, status } = error?.response || {};
        if (status === 404) {
          setError({ message: data?.message, status: status });
        } else {
          setError({
            error: data?.message || "Unable to load orders right now.",
            status: status || 500,
          });
        }
      })
      .finally(() => {
        setIsOrdersFetching(false);
      });
  };
  useEffect(() => {
    if (!authToken) {
      navigate(`/login?redirect=${encodeURIComponent(location?.pathname)}`);
    } else {
      getAllOrders();
    }
  }, [authToken, currentPage, navigate, location?.pathname]);

  useEffect(() => {
    if (!embedded) {
      window.scrollTo(0, 0);
    }
  }, [currentPage, embedded]);

  if (isOrdersFetching) {
    return <OrdersSkeleton embedded={embedded} />;
  }
  if (error?.status >= 500) {
    return <ServerError />;
  }
  if (error?.error) {
    return (
      <div className={`min-h-[50vh] flex flex-col items-center justify-center gap-3 p-6 text-center ${theme === "dark" ? "bg-gray-900 text-white" : "bg-slate-50 text-gray-900"}`}>
        <p className="text-lg font-semibold">{error.error}</p>
        <Button btntext="Retry" onClick={getAllOrders} className="rounded-xl bg-indigo-600 px-5 py-2 text-sm text-white hover:bg-indigo-700" />
      </div>
    );
  }

  const isDark = theme === "dark";
  const pageSurface = isDark ? "bg-gray-900 text-white" : "bg-slate-50 text-gray-900";
  const paginationBtnBase =
    "inline-flex h-9 min-w-[2.25rem] items-center justify-center rounded-xl px-3 text-sm font-semibold font-roboto transition-all duration-200";
  const paginationIdleBtn = isDark
    ? "bg-gray-800 text-gray-200 border border-gray-700 hover:bg-gray-700"
    : "bg-white text-gray-700 border border-gray-200 hover:bg-indigo-50 hover:border-indigo-200 hover:text-indigo-600";

  if (!ordersArr.length && !isOrdersFetching) {
    return (
      <div className={`${embedded ? "min-h-full" : "min-h-screen"} ${pageSurface} px-4 py-10 transition-colors duration-300`}>
        <div
          className={`mx-auto flex max-w-xl flex-col items-center justify-center rounded-[28px] border border-dashed p-10 text-center ${
            isDark ? "border-gray-700 bg-gray-950/70 text-gray-300" : "border-gray-300 bg-white text-gray-600"
          }`}
        >
          <div className={`mb-4 rounded-2xl p-4 ${isDark ? "bg-indigo-500/15 text-indigo-300" : "bg-indigo-50 text-indigo-600"}`}>
            <FiShoppingBag className="text-3xl" />
          </div>
          <h2 className={`font-roboto text-2xl font-bold ${isDark ? "text-white" : "text-gray-900"}`}>
            No Orders Yet
          </h2>
          <p className="mt-2 max-w-sm text-sm font-roboto">
            When you place an order, your order tracking and history will appear here.
          </p>
          <Link
            to="/products"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
          >
            Explore Products
          </Link>
        </div>
      </div>
    );
  }
  return (
    ordersArr?.length > 0 && (
      <div className={`${embedded ? "min-h-full" : "min-h-screen"} ${pageSurface} transition-colors duration-300`}>
        <div
          className={`mx-auto flex w-full max-w-6xl flex-col gap-5 ${
            embedded ? "py-4" : "py-6"
          } px-3 tablet:px-6`}
        >
          <section
            className={`rounded-[28px] border px-6 py-6 shadow-sm ${
              isDark
                ? "border-gray-800 bg-gradient-to-br from-gray-900 via-gray-800/90 to-indigo-950/60"
                : "border-indigo-100 bg-gradient-to-br from-white via-indigo-50/40 to-sky-50/60"
            }`}
          >
            <div className="flex flex-col gap-3 small-device:flex-row small-device:items-end small-device:justify-between">
              <div>
                <span
                  className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold uppercase tracking-[0.18em] ${
                    isDark ? "bg-white/10 text-indigo-200" : "bg-white text-indigo-600 shadow-sm"
                  }`}
                >
                  <FiPackage />
                  Orders
                </span>
                <h2 className="mt-3 font-roboto text-2xl font-bold tablet:text-3xl">
                  Order History
                </h2>
              </div>
              <span
                className={`inline-flex w-max items-center rounded-full border px-3.5 py-1.5 text-xs font-semibold font-roboto ${
                  isDark
                    ? "border-gray-700 bg-gray-800/80 text-gray-300"
                    : "border-gray-200 bg-white/90 text-gray-600"
                }`}
              >
                Showing {orderRange?.startOrderIndex}–{orderRange?.endOrderIndex} of {orderCount} orders
              </span>
            </div>
          </section>

          <div className="grid grid-cols-1 gap-4">
            {ordersArr?.map((order, idx) => (
              <OrderCard order={order} key={order?.orderId || order?._id || order?.id || idx} />
            ))}
          </div>

          {totalPages > 1 && (
            <nav
              aria-label="Orders pagination"
              className={`mt-2 flex flex-col items-center justify-between gap-4 rounded-2xl border px-5 py-4 shadow-sm tablet:flex-row ${
                isDark ? "border-gray-800 bg-gray-950/80" : "border-gray-200 bg-white"
              }`}
            >
              <p className={`text-sm font-roboto ${isDark ? "text-gray-400" : "text-gray-500"}`}>
                Showing{" "}
                <span className={`font-semibold ${isDark ? "text-gray-200" : "text-gray-900"}`}>
                  {orderRange?.startOrderIndex}–{orderRange?.endOrderIndex}
                </span>{" "}
                of{" "}
                <span className={`font-semibold ${isDark ? "text-gray-200" : "text-gray-900"}`}>
                  {orderCount}
                </span>{" "}
                orders · Page {currentPage} of {totalPages}
              </p>

              <div className="flex flex-wrap items-center justify-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setCurrentPage((prev) => (prev > 1 ? prev - 1 : prev))}
                  disabled={currentPage === 1}
                  className={`${paginationBtnBase} gap-1 disabled:cursor-not-allowed disabled:opacity-45 ${paginationIdleBtn}`}
                >
                  <FiChevronLeft />
                  Prev
                </button>

                {currentPage > 2 && (
                  <>
                    <button
                      type="button"
                      onClick={() => setCurrentPage(1)}
                      className={`${paginationBtnBase} ${paginationIdleBtn}`}
                    >
                      1
                    </button>
                    {currentPage > 3 && (
                      <span className={`px-1 text-sm ${isDark ? "text-gray-500" : "text-gray-400"}`}>…</span>
                    )}
                  </>
                )}

                {visiblePages.map((page) => (
                  <button
                    type="button"
                    key={page}
                    onClick={() => setCurrentPage(page)}
                    className={`${paginationBtnBase} ${
                      page === currentPage ? "bg-indigo-600 text-white shadow-sm" : paginationIdleBtn
                    }`}
                  >
                    {page}
                  </button>
                ))}

                {currentPage < totalPages - 1 && (
                  <>
                    {currentPage < totalPages - 2 && (
                      <span className={`px-1 text-sm ${isDark ? "text-gray-500" : "text-gray-400"}`}>…</span>
                    )}
                    <button
                      type="button"
                      onClick={() => setCurrentPage(totalPages)}
                      className={`${paginationBtnBase} ${paginationIdleBtn}`}
                    >
                      {totalPages}
                    </button>
                  </>
                )}

                <button
                  type="button"
                  onClick={() => setCurrentPage((prev) => (prev < totalPages ? prev + 1 : prev))}
                  disabled={currentPage === totalPages}
                  className={`${paginationBtnBase} gap-1 disabled:cursor-not-allowed disabled:opacity-45 ${paginationIdleBtn}`}
                >
                  Next
                  <FiChevronRight />
                </button>
              </div>
            </nav>
          )}
        </div>
      </div>
    )
  );
};

export default OrdersContainer;
