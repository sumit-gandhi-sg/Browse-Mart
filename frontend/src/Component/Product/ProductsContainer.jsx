import axios from "axios";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  FiChevronLeft,
  FiChevronRight,
  FiPackage,
  FiRotateCcw,
  FiX,
} from "react-icons/fi";
import Productcard from "./ProductCard";
import ProductCardSkeleton from "./ProductCardSkeleton";
import { ServerError } from "../../LIBS";
import { useTheme } from "../../Context/themeContext";
import { useAuth } from "../../Context/authContext";
import { useUser } from "../../Context/userContext";
import { useCategory } from "../../Context/categoryContext";
import noResultImage from "../../assets/images/noResult.png";

const SERVER_URL = import.meta.env.VITE_SERVER_URL;
const SKELETON_CARD_COUNT = 10;

const ProductsContainer = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { theme } = useTheme();
  const { authToken } = useAuth();
  const { userDetail } = useUser();
  const { categories } = useCategory();
  const isDark = theme === "dark";

  const [filteredProduct, setFilteredProduct] = useState([]);
  const [totalPages, setTotalPages] = useState(1);
  const [productCount, setProductCount] = useState(0);
  const [productRange, setProductRange] = useState({
    startProductIndex: 0,
    endProductIndex: 0,
  });
  const [isDataFetched, setIsDataFetched] = useState(false);
  const [error, setError] = useState({});

  const searchQuery = searchParams.get("q")?.trim() || "";
  const searchCategory = searchParams.get("category")?.trim() || "";
  const parsedPage = Number.parseInt(searchParams.get("page") || "1", 10);
  const currentPage = Number.isInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1;

  const mainCategories = useMemo(
    () =>
      (categories || []).filter(
        (cat) => cat?.parentCategory === null && cat?.name
      ),
    [categories]
  );

  const visiblePages = useMemo(
    () =>
      Array.from({ length: totalPages }, (_, index) => index + 1)
        .filter((page) => page >= Math.max(1, currentPage - 1))
        .filter((page) => page <= Math.min(totalPages, currentPage + 1)),
    [totalPages, currentPage]
  );

  const goToPage = (nextPage) => {
    const clamped = Math.max(1, Math.min(totalPages, nextPage));
    if (clamped === currentPage) return;
    const next = new URLSearchParams(searchParams);
    if (clamped <= 1) {
      next.delete("page");
    } else {
      next.set("page", String(clamped));
    }
    setSearchParams(next);
  };

  const selectCategory = (categoryName) => {
    const next = new URLSearchParams(searchParams);
    next.delete("page");
    if (!categoryName || categoryName === searchCategory) {
      next.delete("category");
    } else {
      next.set("category", categoryName);
    }
    setSearchParams(next);
  };

  const clearSearchQuery = () => {
    const next = new URLSearchParams(searchParams);
    next.delete("q");
    next.delete("page");
    setSearchParams(next);
  };

  const clearAllFilters = () => {
    setSearchParams({});
  };

  useEffect(() => {
    let cancelled = false;
    setError({});
    setIsDataFetched(false);

    axios
      .get(`${SERVER_URL}/api/product/get-all-products`, {
        headers: authToken
          ? { Authorization: `Bearer ${authToken}` }
          : undefined,
        params: {
          searchQuery: searchQuery || undefined,
          searchCategory: searchCategory || undefined,
          page: currentPage,
        },
      })
      .then((response) => {
        if (cancelled) return;
        const { data, status } = response;
        if (status === 200) {
          setFilteredProduct(data?.products || []);
          setTotalPages(data?.totalPages || 1);
          setProductCount(data?.totalProducts || 0);
          setProductRange({
            startProductIndex: data?.startProductIndex || 0,
            endProductIndex: data?.endProductIndex || 0,
          });
        }
      })
      .catch((err) => {
        if (cancelled) return;
        const message =
          err?.response?.data?.message ||
          err?.message ||
          "Something went wrong";
        setError({ errorMessage: message });
      })
      .finally(() => {
        if (!cancelled) setIsDataFetched(true);
      });

    return () => {
      cancelled = true;
    };
  }, [authToken, searchQuery, searchCategory, currentPage]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [currentPage, searchCategory, searchQuery]);

  if (error.errorMessage) {
    return <ServerError />;
  }

  const hasActiveFilters = Boolean(searchQuery || searchCategory);
  const headingTitle = searchQuery
    ? `Results for "${searchQuery}"`
    : searchCategory || "Explore All Products";

  const paginationBtnBase = `inline-flex h-9 min-w-[2.25rem] items-center justify-center rounded-xl px-3 text-sm font-semibold font-roboto transition-all duration-200`;
  const paginationIdleBtn = isDark
    ? "bg-gray-800 text-gray-200 border border-gray-700 hover:bg-gray-700 hover:border-gray-600"
    : "bg-white text-gray-700 border border-gray-200 hover:bg-indigo-50 hover:border-indigo-200 hover:text-indigo-600";

  return (
    <div
      className={`min-h-screen transition-colors duration-300 ${
        isDark ? "bg-gray-900 text-white" : "bg-slate-50 text-gray-900"
      }`}
    >
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-6 mobile:px-4 tablet:px-6 laptop:px-8">
        {/* ── Catalog Header & Filter Bar ──────────────────────────── */}
        <section
          className={`rounded-[28px] border px-6 py-6 shadow-sm transition-colors duration-300 mobile:px-4 ${
            isDark
              ? "border-gray-800 bg-gradient-to-br from-gray-900 via-gray-800/95 to-indigo-950/60"
              : "border-indigo-100 bg-gradient-to-br from-white via-indigo-50/40 to-sky-50/60"
          }`}
        >
          <div className="flex flex-col gap-4 tablet:flex-row tablet:items-end tablet:justify-between">
            <div>
              <span
                className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold uppercase tracking-[0.18em] ${
                  isDark
                    ? "bg-white/10 text-indigo-200"
                    : "bg-white text-indigo-600 shadow-sm"
                }`}
              >
                <FiPackage className="text-sm" />
                Catalog
              </span>
              <h1 className="mt-3 font-roboto text-2xl font-bold tracking-tight tablet:text-3xl">
                {headingTitle}
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {!isDataFetched ? (
                <div
                  className={`h-8 w-44 rounded-full animate-pulse ${
                    isDark ? "bg-gray-700" : "bg-gray-200"
                  }`}
                />
              ) : (
                <span
                  className={`inline-flex items-center rounded-full border px-3.5 py-1.5 text-xs font-semibold font-roboto ${
                    isDark
                      ? "border-gray-700 bg-gray-800/80 text-gray-300"
                      : "border-gray-200 bg-white/90 text-gray-600"
                  }`}
                >
                  {productCount > 0
                    ? `Showing ${productRange.startProductIndex}–${productRange.endProductIndex} of ${productCount} products`
                    : "0 products found"}
                </span>
              )}
            </div>
          </div>

          {/* Active Search Chip + Quick Category Filter Pills */}
          {(mainCategories.length > 0 || hasActiveFilters) && (
            <div className="mt-5 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => selectCategory("")}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold font-roboto transition-all duration-200 ${
                  !searchCategory
                    ? "bg-indigo-600 text-white shadow-sm"
                    : isDark
                      ? "bg-gray-800 text-gray-300 hover:bg-gray-700"
                      : "bg-white text-gray-700 border border-gray-200 hover:border-indigo-300 hover:text-indigo-600"
                }`}
              >
                All
              </button>

              {mainCategories.map((cat) => {
                const isSelected =
                  searchCategory.toLowerCase() === cat.name.toLowerCase();
                return (
                  <button
                    key={cat._id || cat.name}
                    type="button"
                    onClick={() => selectCategory(cat.name)}
                    className={`rounded-full px-4 py-1.5 text-xs font-semibold font-roboto transition-all duration-200 ${
                      isSelected
                        ? "bg-indigo-600 text-white shadow-sm"
                        : isDark
                          ? "bg-gray-800 text-gray-300 hover:bg-gray-700"
                          : "bg-white text-gray-700 border border-gray-200 hover:border-indigo-300 hover:text-indigo-600"
                    }`}
                  >
                    {cat.name}
                  </button>
                );
              })}

              {searchQuery && (
                <button
                  type="button"
                  onClick={clearSearchQuery}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold font-roboto transition-colors ${
                    isDark
                      ? "bg-indigo-950 text-indigo-200 border border-indigo-800 hover:bg-indigo-900"
                      : "bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100"
                  }`}
                >
                  Search: {searchQuery}
                  <FiX className="text-sm" />
                </button>
              )}

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className={`ml-auto inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold font-roboto transition-colors ${
                    isDark
                      ? "text-gray-300 hover:bg-gray-800"
                      : "text-gray-600 hover:bg-white"
                  }`}
                >
                  <FiRotateCcw className="text-xs" />
                  Reset filters
                </button>
              )}
            </div>
          )}
        </section>

        {/* ── Loading Skeleton Grid ────────────────────────────────── */}
        {!isDataFetched && (
          <section
            aria-label="Loading products"
            className="grid grid-cols-1 gap-4 mobile:grid-cols-2 tablet:grid-cols-3 laptop:grid-cols-4 desktop:grid-cols-5 large-device:grid-cols-6"
          >
            {Array.from({ length: SKELETON_CARD_COUNT }, (_, idx) => (
              <ProductCardSkeleton key={idx} />
            ))}
          </section>
        )}

        {/* ── Empty Result State ───────────────────────────────────── */}
        {isDataFetched && filteredProduct.length === 0 && (
          <section
            className={`flex flex-col items-center justify-center rounded-[28px] border px-6 py-14 text-center ${
              isDark
                ? "border-gray-800 bg-gray-950/60"
                : "border-gray-200 bg-white"
            }`}
          >
            <img
              src={noResultImage}
              alt="No products found"
              className="w-full max-w-[260px] object-contain"
            />
            <h2 className="mt-4 font-roboto text-xl font-bold">
              No Results Found
            </h2>
            <p
              className={`mt-2 max-w-md text-sm font-roboto ${
                isDark ? "text-gray-400" : "text-gray-500"
              }`}
            >
              We could not find any products matching your current filters. Try
              another search or browse all categories.
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearAllFilters}
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition-all hover:bg-indigo-700"
              >
                <FiRotateCcw />
                Show All Products
              </button>
            )}
          </section>
        )}

        {/* ── Product Grid & Natural Bottom Pagination ─────────────── */}
        {isDataFetched && filteredProduct.length > 0 && (
          <>
            <section className="grid grid-cols-1 gap-4 mobile:grid-cols-2 tablet:grid-cols-3 laptop:grid-cols-4 desktop:grid-cols-5 large-device:grid-cols-6">
              {filteredProduct.map((product) => (
                <div className="h-full w-full" key={product?.id || product?._id}>
                  <Productcard
                    product={product}
                    userDetail={userDetail}
                    authToken={authToken}
                  />
                </div>
              ))}
            </section>

            {totalPages > 1 && (
              <nav
                aria-label="Pagination"
                className={`mt-2 flex flex-col items-center justify-between gap-4 rounded-2xl border px-5 py-4 shadow-sm tablet:flex-row ${
                  isDark
                    ? "border-gray-800 bg-gray-950/80"
                    : "border-gray-200 bg-white"
                }`}
              >
                <p
                  className={`text-sm font-roboto ${
                    isDark ? "text-gray-400" : "text-gray-500"
                  }`}
                >
                  Showing{" "}
                  <span
                    className={`font-semibold ${
                      isDark ? "text-gray-200" : "text-gray-900"
                    }`}
                  >
                    {productRange.startProductIndex}–{productRange.endProductIndex}
                  </span>{" "}
                  of{" "}
                  <span
                    className={`font-semibold ${
                      isDark ? "text-gray-200" : "text-gray-900"
                    }`}
                  >
                    {productCount}
                  </span>{" "}
                  results · Page {currentPage} of {totalPages}
                </p>

                <div className="flex flex-wrap items-center justify-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => goToPage(currentPage - 1)}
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
                        onClick={() => goToPage(1)}
                        className={`${paginationBtnBase} ${paginationIdleBtn}`}
                      >
                        1
                      </button>
                      {currentPage > 3 && (
                        <span
                          className={`px-1 text-sm ${
                            isDark ? "text-gray-500" : "text-gray-400"
                          }`}
                        >
                          …
                        </span>
                      )}
                    </>
                  )}

                  {visiblePages.map((page) => (
                    <button
                      type="button"
                      key={page}
                      onClick={() => goToPage(page)}
                      aria-current={page === currentPage ? "page" : undefined}
                      className={`${paginationBtnBase} ${
                        page === currentPage
                          ? "bg-indigo-600 text-white shadow-sm"
                          : paginationIdleBtn
                      }`}
                    >
                      {page}
                    </button>
                  ))}

                  {currentPage < totalPages - 1 && (
                    <>
                      {currentPage < totalPages - 2 && (
                        <span
                          className={`px-1 text-sm ${
                            isDark ? "text-gray-500" : "text-gray-400"
                          }`}
                        >
                          …
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => goToPage(totalPages)}
                        className={`${paginationBtnBase} ${paginationIdleBtn}`}
                      >
                        {totalPages}
                      </button>
                    </>
                  )}

                  <button
                    type="button"
                    onClick={() => goToPage(currentPage + 1)}
                    disabled={currentPage === totalPages}
                    className={`${paginationBtnBase} gap-1 disabled:cursor-not-allowed disabled:opacity-45 ${paginationIdleBtn}`}
                  >
                    Next
                    <FiChevronRight />
                  </button>
                </div>
              </nav>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default ProductsContainer;
