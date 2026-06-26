"use client";

import { LogOut } from "lucide-react";
import { useState } from "react";

export function LogoutButton() {
  const [loading, setLoading] = useState(false);

  async function logout() {
    setLoading(true);
    await fetch("/api/logout", { method: "POST" });
    window.location.href = "/";
  }

  return (
    <button
      className="inline-flex items-center justify-center gap-2 rounded-md border border-stone-800 bg-stone-950 px-3 py-2 text-sm text-stone-300 transition hover:bg-stone-900 hover:text-white disabled:opacity-60"
      disabled={loading}
      onClick={logout}
      type="button"
    >
      <LogOut size={15} />
      {loading ? "Leaving..." : "Log out"}
    </button>
  );
}
