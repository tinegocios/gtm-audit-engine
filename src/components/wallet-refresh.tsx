"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export function WalletRefresh({ seconds = 30 }: { seconds?: number }) {
  const router = useRouter();
  useEffect(() => {
    const i = setInterval(() => router.refresh(), seconds * 1000);
    return () => clearInterval(i);
  }, [router, seconds]);
  return null;
}
