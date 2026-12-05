import React, { useState } from "react";
import { useTheme } from "../Context/themeContext";
import { FaEyeSlash, FaEye } from "react-icons/fa";

const PasswordEye = ({ password, error, isShow, onToggle }) => {
  const [internalShow, setInternalShow] = useState(false);
  const isPasswordShow = typeof isShow === "boolean" ? isShow : internalShow;
  const passwordToggle = () => {
    if (typeof onToggle === "function") {
      onToggle(!isPasswordShow);
    } else {
      setInternalShow((prev) => !prev);
    }
  };
  const { theme } = useTheme();
  return (
    <button
      type="button"
      onClick={passwordToggle}
      aria-label={isPasswordShow ? "Hide password" : "Show password"}
      className={`hover:cursor-pointer absolute right-3 -translate-y-1/2 ${
        password ? "flex items-center justify-center" : "hidden"
      } ${error?.password ? "top-1/3" : "top-1/2"}`}
    >
      {isPasswordShow ? (
        <FaEyeSlash
          className={`${theme === "dark" ? "text-white" : "text-gray-900"}`}
        />
      ) : (
        <FaEye
          className={` ${theme === "dark" ? "text-white" : "text-gray-900"}`}
        />
      )}
    </button>
  );
};

export default PasswordEye;
