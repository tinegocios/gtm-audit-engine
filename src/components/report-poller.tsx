"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export function ReportPoller({ token }: { token: string }) {
  const router = useRouter();

  useEffect(() => {
    const interval = setInterval(async () => {
      try {
        const res = await fetch(`/api/public/${token}/status`);
        if (!res.ok) return;
        const data = await res.json();
        if (data.project?.reportReady) {
          clearInterval(interval);
          router.refresh();
        }
      } catch {
        // network hiccup — keep polling
      }
    }, 3000);
    return () => clearInterval(interval);
  }, [token, router]);

  return null;
}
