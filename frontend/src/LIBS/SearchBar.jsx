import React, { useState, useEffect, useRef } from "react";
import Input from "./Input";
import { useTheme } from "../Context/themeContext";
import Button from "./Button";
import { FaSearch } from "react-icons/fa";
import { useNavigate } from "react-router-dom";
import { MdClose } from "react-icons/md";

const SearchBar = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const { theme } = useTheme();
  const [searchHistory, setSearchHistory] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const navigate = useNavigate();
  const searchRef = useRef(null);
  const inputRef = useRef(null);

  // Handle search
  const handleSearch = () => {
    const trimmed = searchQuery.trim();
    if (trimmed === "") {
      inputRef.current?.focus();
      setShowDropdown(true);
      return;
    }

    const updatedHistory = [
      trimmed,
      ...searchHistory.filter((term) => term !== trimmed),
    ];
    setSearchHistory(updatedHistory);
    localStorage.setItem("searchHistory", JSON.stringify(updatedHistory));

    navigate(`/products?q=${encodeURIComponent(trimmed)}`);
    setSearchQuery("");
    setShowDropdown(false); // Hide dropdown after searching
  };

  // Delete a search term without closing dropdown
  const handleDelete = (term, e) => {
    e.stopPropagation(); // Prevent closing dropdown
    const updatedHistory = searchHistory.filter((item) => item !== term);
    setSearchHistory(updatedHistory);
    localStorage.setItem("searchHistory", JSON.stringify(updatedHistory));
  };
  // Hide dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener("click", handleClickOutside);
    return () => document.removeEventListener("click", handleClickOutside);
  }, []);
  // Load search history from localStorage on mount
  useEffect(() => {
    try {
      const raw = localStorage.getItem("searchHistory");
      const storedHistory = raw ? JSON.parse(raw) : [];
      setSearchHistory(Array.isArray(storedHistory) ? storedHistory : []);
    } catch {
      localStorage.removeItem("searchHistory");
      setSearchHistory([]);
    }
  }, []);

  return (
    <div
      className={`relative  group h-9  border-0 items-center transition-all duration-300  rounded-lg`}
      ref={searchRef}
    >
      {/* Search Input */}
      <Input
        ref={inputRef}
        type="text"
        placeholder="Search..."
        onChange={(e) => setSearchQuery(e.target.value)}
        onFocus={() => setShowDropdown(true)} // Show dropdown on focus
        value={searchQuery}
        className={` mobile:group-focus-within:block mobile:absolute mobile:hidden small-device:block small-device:relative  mobile:right-2 mobile:top-1/2 mobile:-translate-y-1/2  small-device:right-0 small-device:top-0 small-device:-translate-y-0 p-2 pl-4 pr-10 w-full min-w-40 h-full  ${
          theme === "dark" ? "bg-gray-700 text-white" : "bg-white text-gray-900"
        } rounded-lg `}
        onKeyDown={(e) => e.key === "Enter" && handleSearch()}
      />

      {/* Search Button */}
      <Button
        className={`absolute focus-within:mobile:right-3 mobile:right-0 small-device:right-2 top-1/2 -translate-y-1/2 hover:text-indigo-600 ${
          theme === "dark" ? "text-gray-300" : "text-gray-600"
        }`}
        icon={<FaSearch />}
        onClick={handleSearch}
      />

      {/* Dropdown for previous searches */}
      {showDropdown && searchHistory.length > 0 && (
        <div
          className={`absolute mobile:right-2 mobile:top-1/3 mobile:translate-y-1/3 small-device:right-0 small-device:translate-y-0 small-device:top-full w-full min-w-40 border rounded-xl shadow-lg mt-1 max-h-48 overflow-y-auto ${
            theme === "dark"
              ? "border-gray-700 bg-gray-800 text-gray-100"
              : "border-gray-200 bg-white text-gray-900"
          }`}
        >
          {searchHistory.map((term, index) => (
            <div
              key={index}
              className={`flex justify-between items-center border-b last:border-b-0 ${
                theme === "dark"
                  ? "even:bg-gray-700/60 border-gray-700"
                  : "even:bg-gray-50 border-gray-100"
              }`}
            >
              <span
                className="cursor-pointer w-full p-3"
                onClick={() => {
                  setShowDropdown(false);
                  navigate(`/products?q=${encodeURIComponent(term?.trim())}`);
                }}
              >
                {term}
              </span>
              <Button
                icon={<MdClose className="text-red-500 font-bold " />}
                onClick={(e) => handleDelete(term, e)}
                className="p-3 "
                // <close
              />
              {/* <Cross */}
              {/* <button
                onClick={(e) => handleDelete(term, e)}
                className="text-red-500 font-bold"
              >
                ×
              </button> */}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default SearchBar;
