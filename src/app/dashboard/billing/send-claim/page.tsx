"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { SendClaimCard } from "@/components/billing/send-claim-card";

export default function SendClaimOnlyPage() {
  const router = useRouter();

  return (
    <div className="mx-auto w-full max-w-2xl">
      <SendClaimCard onSuccess={() => router.refresh()} />
    </div>
  );
}
