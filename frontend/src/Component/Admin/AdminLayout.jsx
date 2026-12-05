import React, { useEffect } from "react";
import {
  MdCategory,
  MdDashboard,
  MdEmail,
  MdInventory2,
  MdPeople,
} from "react-icons/md";
import { useTheme } from "../../Context/themeContext";
import { SideBar } from "../../LIBS";
import { Outlet, useLocation } from "react-router-dom";
import { ErrorBoundary } from "../ErrorBoundary";

const ADMIN_TABS = [
  { id: 1, name: "Dashboard", icon: MdDashboard, navigate: "" },
  { id: 2, name: "Users Directory", icon: MdPeople, navigate: "users" },
  { id: 3, name: "Global Inventory", icon: MdInventory2, navigate: "products" },
  { id: 4, name: "Categories", icon: MdCategory, navigate: "categories" },
  { id: 5, name: "Newsletter", icon: MdEmail, navigate: "newsletter" },
];

const AdminLayout = () => {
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
      <SideBar title="Admin Panel" tabs={ADMIN_TABS} />
      <div className="flex-1 min-w-0 p-4 mobile:p-3 tablet:p-6 transition-all duration-300 overflow-x-hidden">
        <ErrorBoundary level="page" name="AdminOutlet" resetKeys={[location.pathname]}>
          <Outlet />
        </ErrorBoundary>
      </div>
    </div>
  );
};

export default AdminLayout;
