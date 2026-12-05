import React from "react";
import { useTheme } from "../../Context/themeContext";

const useShimmerClasses = () => {
  const { theme } = useTheme();
  const isDark = theme === "dark";
  return {
    isDark,
    page: isDark ? "bg-gray-900 text-white" : "bg-slate-50 text-gray-900",
    card: isDark ? "bg-gray-950/70 border-gray-800" : "bg-white border-gray-200",
    block: isDark ? "bg-gray-800" : "bg-gray-200",
    soft: isDark ? "bg-gray-800/60" : "bg-gray-100",
  };
};

export const CartSkeleton = () => {
  const s = useShimmerClasses();
  return (
    <div className={`min-h-screen ${s.page}`}>
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-6 tablet:px-6 laptop:px-8 animate-pulse">
        <div className={`rounded-[28px] border p-6 ${s.card}`}>
          <div className={`h-7 w-32 rounded-full ${s.soft}`} />
          <div className={`mt-4 h-8 w-72 rounded-xl ${s.block}`} />
          <div className={`mt-2 h-4 w-96 max-w-full rounded-full ${s.soft}`} />
        </div>
        <div className="grid gap-6 laptop:grid-cols-[minmax(0,1.6fr)_380px]">
          <div className={`rounded-[28px] border p-4 space-y-4 ${s.card}`}>
            {[1, 2, 3].map((i) => (
              <div key={i} className={`flex gap-4 rounded-[24px] border p-4 ${s.card}`}>
                <div className={`h-28 w-28 shrink-0 rounded-2xl ${s.block}`} />
                <div className="flex-1 space-y-3">
                  <div className={`h-5 w-3/5 rounded-full ${s.block}`} />
                  <div className={`h-4 w-4/5 rounded-full ${s.soft}`} />
                  <div className="flex justify-between pt-3">
                    <div className={`h-6 w-20 rounded-full ${s.block}`} />
                    <div className={`h-9 w-28 rounded-full ${s.soft}`} />
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className={`h-80 rounded-[28px] border p-6 space-y-4 ${s.card}`}>
            <div className={`h-7 w-40 rounded-lg ${s.block}`} />
            <div className={`h-4 w-full rounded-full ${s.soft}`} />
            <div className={`h-4 w-full rounded-full ${s.soft}`} />
            <div className={`h-4 w-3/4 rounded-full ${s.soft}`} />
            <div className={`mt-6 h-12 w-full rounded-2xl ${s.block}`} />
          </div>
        </div>
      </div>
    </div>
  );
};

export const CheckoutSkeleton = () => {
  const s = useShimmerClasses();
  return (
    <div className={`min-h-screen ${s.page}`}>
      <div className="mx-auto max-w-6xl px-4 py-6 flex gap-6 mobile:flex-col tablet:flex-row animate-pulse">
        <div className="flex-1 space-y-5">
          {[1, 2, 3].map((i) => (
            <div key={i} className={`rounded-2xl border p-5 space-y-4 ${s.card}`}>
              <div className={`h-6 w-48 rounded-lg ${s.block}`} />
              <div className="grid grid-cols-1 gap-4 small-device:grid-cols-2">
                <div className={`h-11 rounded-xl ${s.soft}`} />
                <div className={`h-11 rounded-xl ${s.soft}`} />
              </div>
            </div>
          ))}
        </div>
        <div className="w-full tablet:w-96 space-y-5">
          <div className={`h-56 rounded-2xl border p-5 space-y-3 ${s.card}`}>
            <div className={`h-6 w-36 rounded-lg ${s.block}`} />
            <div className={`h-16 rounded-xl ${s.soft}`} />
            <div className={`h-16 rounded-xl ${s.soft}`} />
          </div>
          <div className={`h-52 rounded-2xl border p-5 space-y-3 ${s.card}`}>
            <div className={`h-5 w-32 rounded-lg ${s.block}`} />
            <div className={`h-4 w-full rounded-full ${s.soft}`} />
            <div className={`h-12 w-full rounded-xl ${s.block}`} />
          </div>
        </div>
      </div>
    </div>
  );
};

export const ProductDetailSkeleton = () => {
  const s = useShimmerClasses();
  return (
    <div className={`min-h-screen ${s.page}`}>
      <div className="max-w-7xl mx-auto p-4 tablet:p-6 flex flex-col tablet:flex-row gap-6 animate-pulse">
        <div className="w-full tablet:w-1/2 flex gap-3">
          <div className="hidden small-device:flex flex-col gap-2 w-16">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className={`h-16 w-16 rounded-lg ${s.soft}`} />
            ))}
          </div>
          <div className={`aspect-square flex-1 rounded-2xl ${s.block}`} />
        </div>
        <div className="w-full tablet:w-1/2 space-y-4 pt-2">
          <div className={`h-6 w-28 rounded-full ${s.soft}`} />
          <div className={`h-8 w-4/5 rounded-xl ${s.block}`} />
          <div className={`h-5 w-40 rounded-full ${s.soft}`} />
          <div className={`h-10 w-36 rounded-xl ${s.block}`} />
          <div className="flex gap-3 pt-2">
            <div className={`h-12 flex-1 rounded-xl ${s.block}`} />
            <div className={`h-12 flex-1 rounded-xl ${s.soft}`} />
          </div>
          <div className={`h-32 w-full rounded-2xl ${s.soft}`} />
        </div>
      </div>
    </div>
  );
};

export const OrdersSkeleton = ({ embedded = false }) => {
  const s = useShimmerClasses();
  return (
    <div className={`${embedded ? "min-h-full" : "min-h-screen"} ${s.page}`}>
      <div className="mx-auto max-w-6xl px-3 tablet:px-6 py-6 space-y-5 animate-pulse">
        <div className={`rounded-[28px] border p-6 ${s.card}`}>
          <div className={`h-6 w-28 rounded-full ${s.soft}`} />
          <div className={`mt-3 h-8 w-56 rounded-xl ${s.block}`} />
        </div>
        {[1, 2, 3].map((i) => (
          <div key={i} className={`rounded-[24px] border p-5 space-y-4 ${s.card}`}>
            <div className="flex justify-between gap-4">
              <div className={`h-5 w-44 rounded-full ${s.block}`} />
              <div className={`h-8 w-28 rounded-full ${s.soft}`} />
            </div>
            <div className="flex gap-4">
              <div className={`h-24 w-24 rounded-xl ${s.block}`} />
              <div className="flex-1 space-y-2.5">
                <div className={`h-5 w-3/4 rounded-full ${s.block}`} />
                <div className={`h-4 w-1/2 rounded-full ${s.soft}`} />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export const OrderDetailSkeleton = () => {
  const s = useShimmerClasses();
  return (
    <div className={`min-h-screen ${s.page}`}>
      <div className="mx-auto max-w-6xl px-4 py-8 space-y-6 animate-pulse">
        <div className={`h-36 rounded-[28px] border p-6 ${s.card}`} />
        <div className="grid gap-6 laptop:grid-cols-3">
          <div className={`h-80 rounded-[24px] border laptop:col-span-2 ${s.card}`} />
          <div className={`h-80 rounded-[24px] border ${s.card}`} />
        </div>
      </div>
    </div>
  );
};

export const WishlistSkeleton = () => {
  const s = useShimmerClasses();
  return (
    <div className={`h-full w-full ${s.page}`}>
      <div className="mx-auto max-w-6xl p-4 small-device:p-5 space-y-5 animate-pulse">
        <div className={`rounded-[28px] border p-6 ${s.card}`}>
          <div className={`h-6 w-28 rounded-full ${s.soft}`} />
          <div className={`mt-4 h-8 w-80 max-w-full rounded-xl ${s.block}`} />
        </div>
        {[1, 2, 3].map((i) => (
          <div key={i} className={`flex gap-4 rounded-[28px] border p-4 ${s.card}`}>
            <div className={`h-40 w-44 shrink-0 rounded-[22px] ${s.block}`} />
            <div className="flex-1 space-y-3 py-2">
              <div className={`h-5 w-2/3 rounded-full ${s.block}`} />
              <div className={`h-4 w-1/2 rounded-full ${s.soft}`} />
              <div className={`h-10 w-40 rounded-xl mt-6 ${s.block}`} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export const ProfileSkeleton = () => {
  const s = useShimmerClasses();
  return (
    <div className={`flex min-h-screen ${s.page}`}>
      <div className={`hidden w-64 shrink-0 border-r p-6 small-device:block animate-pulse ${s.card}`}>
        <div className={`mx-auto h-16 w-16 rounded-full ${s.block}`} />
        <div className={`mx-auto mt-3 h-5 w-32 rounded-full ${s.block}`} />
        <div className="mt-8 space-y-3">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className={`h-11 rounded-xl ${s.soft}`} />
          ))}
        </div>
      </div>
      <div className="flex-1 p-6 space-y-6 animate-pulse">
        <div className={`h-10 w-52 rounded-xl ${s.block}`} />
        <div className={`h-48 rounded-[28px] border ${s.card}`} />
        <div className={`h-64 rounded-[28px] border ${s.card}`} />
      </div>
    </div>
  );
};

export const DashboardSkeleton = () => {
  const s = useShimmerClasses();
  return (
    <div className="w-full max-w-7xl mx-auto pb-12 px-2 space-y-8 animate-pulse">
      <div className="space-y-2">
        <div className={`h-8 w-64 rounded-xl ${s.block}`} />
        <div className={`h-4 w-80 max-w-full rounded-full ${s.soft}`} />
      </div>
      <div className="grid grid-cols-1 mobile:grid-cols-2 laptop:grid-cols-4 gap-6">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className={`h-32 rounded-[24px] border p-6 ${s.card}`} />
        ))}
      </div>
      <div className="grid grid-cols-1 desktop:grid-cols-2 gap-8">
        <div className={`h-80 rounded-[24px] border p-6 ${s.card}`} />
        <div className={`h-80 rounded-[24px] border p-6 ${s.card}`} />
      </div>
    </div>
  );
};

export const TablePanelSkeleton = ({ rows = 5 }) => {
  const s = useShimmerClasses();
  return (
    <div className="space-y-4 animate-pulse">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className={`flex items-center gap-4 rounded-2xl border p-4 ${s.card}`}>
          <div className={`h-12 w-12 shrink-0 rounded-xl ${s.block}`} />
          <div className="flex-1 space-y-2">
            <div className={`h-4 w-2/5 rounded-full ${s.block}`} />
            <div className={`h-3.5 w-3/5 rounded-full ${s.soft}`} />
          </div>
          <div className={`h-8 w-24 rounded-full ${s.soft}`} />
        </div>
      ))}
    </div>
  );
};
