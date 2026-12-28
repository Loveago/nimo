import type { Metadata } from "next";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Nothing Here | NimohDollar",
  description:
    "Whatever you are looking for here is not here, but here is a chihuahua for your troubles.",
  icons: {
    icon: [
      { url: "/store/icon.svg", type: "image/svg+xml" },
      { url: "/store/favicon.ico", sizes: "any" },
      { url: "/store/icon.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      { url: "/store/apple-icon.svg", type: "image/svg+xml" },
      { url: "/store/apple-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
};

export default async function StorefrontIndexPage({
  searchParams,
}: {
  searchParams: Promise<{ slug?: string }>;
}) {
  const params = await searchParams;
  const rawSlug = typeof params.slug === "string" ? params.slug.trim().toLowerCase() : "";
  const cleanSlug = rawSlug.replace(/[^a-z0-9-]/g, "");

  if (cleanSlug) {
    redirect(`/store/${cleanSlug}`);
  }

  return (
    <main className="min-h-screen w-full bg-[#FAF9F6] dark:bg-[#0D1117] text-[#14181F] dark:text-[#F4F6F8] flex items-center justify-center px-4 py-10 sm:px-6 selection:bg-[#0B6E4F] selection:text-white">
      <div className="w-full max-w-lg rounded-3xl border border-[#E6E1D8] dark:border-[#2A3441] bg-white dark:bg-[#151B23] p-5 sm:p-8 shadow-sm text-center space-y-6">
        <div className="aspect-square w-full overflow-hidden rounded-2xl border border-[#E6E1D8]/80 dark:border-[#2A3441] bg-[#F2EFE9] dark:bg-[#1D2530]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/chihuahua-chair.jpg"
            alt="A chihuahua sitting calmly in a chair"
            className="h-full w-full object-cover object-center"
          />
        </div>

        <p className="font-display text-lg sm:text-xl font-medium tracking-tight leading-relaxed text-[#14181F] dark:text-[#F4F6F8] px-1">
          Nothing to see here, but here is a cute dog for your troubles.
        </p>
      </div>
    </main>
  );
}
