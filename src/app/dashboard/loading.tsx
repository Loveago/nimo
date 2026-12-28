export default function DashboardLoading() {
  return (
    <div className="space-y-6 p-4 sm:p-6 animate-pulse">
      {/* Header skeleton */}
      <div className="space-y-2">
        <div className="h-7 w-48 rounded-xl bg-[#F2EFE9] dark:bg-[#1D2530]" />
        <div className="h-4 w-72 rounded-xl bg-[#F2EFE9]/70 dark:bg-[#1D2530]/60" />
      </div>

      {/* Stat cards skeleton */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="h-28 rounded-2xl border border-[#E6E1D8] dark:border-[#2A3441] bg-[#FFFFFF] dark:bg-[#151B23] p-4"
          >
            <div className="h-3 w-20 rounded bg-[#F2EFE9] dark:bg-[#1D2530]" />
            <div className="mt-4 h-7 w-28 rounded bg-[#F2EFE9] dark:bg-[#1D2530]" />
          </div>
        ))}
      </div>

      {/* Content table/card skeleton */}
      <div className="h-80 rounded-2xl border border-[#E6E1D8] dark:border-[#2A3441] bg-[#FFFFFF] dark:bg-[#151B23] p-6">
        <div className="h-5 w-36 rounded bg-[#F2EFE9] dark:bg-[#1D2530]" />
        <div className="mt-6 space-y-3">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-10 w-full rounded-xl bg-[#F2EFE9]/70 dark:bg-[#1D2530]/60" />
          ))}
        </div>
      </div>
    </div>
  );
}
