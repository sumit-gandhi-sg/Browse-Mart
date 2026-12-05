import React from "react";

const Hamburger = ({ isShow, SetIsShow, onToggle, className }) => {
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
      className={` ${className} grid gap-0 tablet:hidden relative`}
      onClick={handleToggle}
    >
      <div
        className={`w-full bg-white h-1  transition-all delay-100 rounded-md ${
          isShow ? " transform -rotate-45  origin-right relative bottom-2 " : ""
        }`}
      ></div>
      <div
        className={`w-full bg-white h-1 transition-opacity delay-100 rounded-md ${
          isShow ? " hidden " : ""
        }`}
      ></div>
      <div
        className={`w-full bg-white h-1 transition-all delay-100 rounded-md ${
          isShow ? "transform rotate-45 origin-right relative top-1 " : ""
        }`}
      ></div>
    </button>
  );
};

export default Hamburger;
