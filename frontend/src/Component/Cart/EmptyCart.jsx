import React from "react";
import { Link } from "react-router-dom";
import { FiArrowRight, FiShoppingBag } from "react-icons/fi";
import { useTheme } from "../../Context/themeContext";
import emptyCartImage from "../../assets/images/emptyCart.png";

const EmptyCart = () => {
  const { theme } = useTheme();
  const isDark = theme === "dark";

  return (
    <div
      className={`min-h-screen flex items-center justify-center px-4 py-12 transition-colors duration-300 ${
        isDark ? "bg-gray-900 text-white" : "bg-slate-50 text-gray-900"
      }`}
    >
      <div
        className={`flex w-full max-w-lg flex-col items-center rounded-[28px] border px-6 py-10 text-center shadow-sm ${
          isDark ? "border-gray-800 bg-gray-950/70" : "border-gray-200 bg-white"
        }`}
      >
        <img
          src={emptyCartImage}
          alt="Empty Cart"
          className="w-56 max-w-full object-contain"
        />
        <span
          className={`mt-4 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-semibold uppercase tracking-[0.16em] ${
            isDark ? "bg-white/10 text-indigo-200" : "bg-indigo-50 text-indigo-600"
          }`}
        >
          <FiShoppingBag />
          Cart Empty
        </span>
        <h1 className="mt-3 font-roboto text-2xl font-bold">
          Your cart is currently empty
        </h1>
        <p className={`mt-2 max-w-sm text-sm font-roboto ${isDark ? "text-gray-400" : "text-gray-500"}`}>
          Looks like you haven&apos;t added anything yet. Browse the catalog to find products you&apos;ll love.
        </p>
        <Link
          to="/products"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold font-roboto text-white shadow-sm transition hover:bg-indigo-700"
        >
          Explore Products
          <FiArrowRight />
        </Link>
      </div>
    </div>
  );
};

export default EmptyCart;
