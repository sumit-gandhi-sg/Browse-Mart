// const { createContext, useState, useContext, useEffect } = require("react");
import { createContext, useState, useContext, useEffect } from "react";

const themeContext = createContext();
const useTheme = () => useContext(themeContext);
const ThemeProvider = ({ children }) => {
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem("theme") || "dark";
  });
  const toggleTheme = () => {
    // setTheme(theme === "light"? "dark" : "light");
    setTheme((prevState) => (prevState === "light" ? "dark" : "light"));
  };
  useEffect(() => {
    localStorage.setItem("theme", theme);
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme]);
  return (
    <themeContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </themeContext.Provider>
  );
};

export { ThemeProvider, themeContext, useTheme };
