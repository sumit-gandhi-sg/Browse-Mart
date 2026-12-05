import React from "react";
import { useTheme } from "../../Context/themeContext";

const ProductCardSkeleton = () => {
  const { theme } = useTheme();
  const isDark = theme === "dark";

  const surface = isDark
    ? "bg-gray-800 border-gray-700"
    : "bg-white border-gray-200";
  const shimmer = isDark ? "bg-gray-700" : "bg-gray-200";
  const shimmerSoft = isDark ? "bg-gray-700/70" : "bg-gray-100";

  return (
    <div
      aria-hidden="true"
      className={`flex h-full flex-col overflow-hidden rounded-2xl border animate-pulse ${surface}`}
    >
      <div className={`relative aspect-square w-full ${shimmer}`}>
        <div
          className={`absolute top-2.5 right-2.5 h-8 w-8 rounded-full ${shimmerSoft}`}
        />
        <div
          className={`absolute top-2.5 left-2.5 h-5 w-14 rounded-full ${shimmerSoft}`}
        />
      </div>

      <div className="flex flex-1 flex-col gap-2.5 p-3.5">
        <div className="space-y-2 min-h-[2.5rem]">
          <div className={`h-3.5 w-11/12 rounded-full ${shimmer}`} />
          <div className={`h-3.5 w-3/5 rounded-full ${shimmerSoft}`} />
        </div>

        <div className="flex h-5 items-center gap-1.5">
          <div className={`h-3 w-20 rounded-full ${shimmerSoft}`} />
          <div className={`h-3 w-7 rounded-full ${shimmerSoft}`} />
        </div>

        <div className="flex items-baseline gap-2 pt-0.5">
          <div className={`h-5 w-20 rounded-full ${shimmer}`} />
          <div className={`h-3.5 w-12 rounded-full ${shimmerSoft}`} />
        </div>

        <div className="mt-auto pt-1">
          <div className={`h-9 w-full rounded-xl ${shimmer}`} />
        </div>
      </div>
    </div>
  );
};

export default ProductCardSkeleton;
