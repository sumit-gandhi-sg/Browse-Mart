import React from "react";
import { useTheme } from "../Context/themeContext";

const Hamburger = ({ isShow, SetIsShow, onToggle, className = "" }) => {
  const { theme } = useTheme();
  const barColor = theme === "dark" ? "bg-white" : "bg-gray-900";
  const handleToggle = () => {
    if (typeof SetIsShow === "function") {
      SetIsShow(!isShow);
    } else if (typeof onToggle === "function") {
      onToggle(!isShow);
    }
  };
  return (
    <button
      type="button"
      aria-label="Toggle navigation menu"
      className={`${className} grid gap-0 tablet:hidden relative`}
      onClick={handleToggle}
    >
      <div
        className={`w-full ${barColor} h-1 transition-all delay-100 rounded-md ${
          isShow ? "transform -rotate-45 origin-right relative bottom-2" : ""
        }`}
      ></div>
      <div
        className={`w-full ${barColor} h-1 transition-opacity delay-100 rounded-md ${
          isShow ? "hidden" : ""
        }`}
      ></div>
      <div
        className={`w-full ${barColor} h-1 transition-all delay-100 rounded-md ${
          isShow ? "transform rotate-45 origin-right relative top-1" : ""
        }`}
      ></div>
    </button>
  );
};

export default Hamburger;
