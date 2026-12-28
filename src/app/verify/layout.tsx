import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { absolute: "NimohDollar — Check MTN Number" },
  description: "Check an MTN phone number or see its status.",
};

export default function VerifyLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
