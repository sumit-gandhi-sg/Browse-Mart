import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./Component/App/App.jsx";
import { CartProvider } from "./Context/cartContext.jsx";
import { ThemeProvider } from "./Context/themeContext.jsx";
import { AuthProvider } from "./Context/authContext.jsx";
import { UserProvider } from "./Context/userContext.jsx";
import { CategoryProvider } from "./Context/categoryContext.jsx";
import { ErrorBoundary } from "./Component/ErrorBoundary";
import { registerGlobalErrorListeners } from "./utility/errorReporter.js";

registerGlobalErrorListeners();

if ("serviceWorker" in navigator) {
  navigator.serviceWorker
    .getRegistrations()
    .then((registrations) => {
      registrations.forEach((registration) => {
        registration.unregister();
      });
    })
    .catch(() => {});
}

window.addEventListener("vite:preloadError", (event) => {
  const key = `browsemart:preload-reload:${window.location.pathname}`;
  try {
    if (sessionStorage.getItem(key) !== "1") {
      event.preventDefault();
      sessionStorage.setItem(key, "1");
      window.location.reload();
    }
  } catch {
    window.location.reload();
  }
});

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <ErrorBoundary level="app" name="RootApp">
      <ThemeProvider>
        <AuthProvider>
          <UserProvider>
            <CartProvider>
              <CategoryProvider>
                <App />
              </CategoryProvider>
            </CartProvider>
          </UserProvider>
        </AuthProvider>
      </ThemeProvider>
    </ErrorBoundary>
  </StrictMode>,
);
