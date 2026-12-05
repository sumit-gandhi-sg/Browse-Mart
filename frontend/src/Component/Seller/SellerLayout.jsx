import React, { useEffect } from "react";
import { FaBoxOpen, FaChartPie, FaClipboardList, FaUsers } from "react-icons/fa";
import { useTheme } from "../../Context/themeContext";
import { SideBar } from "../../LIBS";
import { Outlet, useLocation } from "react-router-dom";
import { ErrorBoundary } from "../ErrorBoundary";

const SELLER_TABS = [
  { id: 1, name: "Dashboard", icon: FaChartPie, navigate: "dashboard" },
  { id: 2, name: "Products", icon: FaBoxOpen, navigate: "products" },
  { id: 3, name: "Orders", icon: FaClipboardList, navigate: "orders" },
  { id: 4, name: "Customers", icon: FaUsers, navigate: "customers" },
];

const SellerLayout = () => {
  const { theme } = useTheme();
  const location = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div
      className={`${
        theme === "dark"
          ? "bg-gray-900 text-white"
          : "bg-slate-50 text-gray-900"
      } min-h-screen overflow-x-hidden w-full max-w-[100vw] transition-all duration-300 mobile:text-xs tablet:text-base flex font-roboto`}
    >
      <SideBar title="Seller Panel" tabs={SELLER_TABS} />
      <div className="flex-1 min-w-0 p-4 mobile:p-3 tablet:p-6 transition-all duration-300 overflow-x-hidden">
        <ErrorBoundary level="page" name="SellerOutlet" resetKeys={[location.pathname]}>
          <Outlet />
        </ErrorBoundary>
      </div>
    </div>
  );
};

export default SellerLayout;
