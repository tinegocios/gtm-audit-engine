"use client";

import { useRouter } from "next/navigation";

export function LogoutButton() {
  const router = useRouter();
  return (
    <button
      onClick={async () => {
        await fetch("/api/auth/logout", { method: "POST" });
        router.push("/");
        router.refresh();
      }}
      className="rounded-full border border-white/20 px-4 py-2 text-sm font-medium text-ink hover:bg-surface-2"
    >
      Salir
    </button>
  );
}
