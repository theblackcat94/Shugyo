import Link from "next/link";
import { ChevronDown, Settings, UserRound } from "lucide-react";
import { getCurrentUser } from "@/lib/current-user";
import { LogoutButton } from "@/components/logout-button";

export async function AccountMenu() {
  const user = await getCurrentUser();

  if (!user) {
    return (
      <Link
        className="inline-flex items-center justify-center gap-2 rounded-md border border-stone-800 bg-stone-950 px-3 py-2 text-sm text-stone-300 transition hover:bg-stone-900 hover:text-white"
        href="/"
      >
        <UserRound size={15} />
        Log in
      </Link>
    );
  }

  const initial = user.name.trim().charAt(0).toUpperCase() || "U";

  return (
    <details className="group relative">
      <summary className="flex cursor-pointer list-none items-center gap-2 rounded-md border border-stone-800 bg-stone-950 px-3 py-2 marker:hidden">
        <div className="flex size-7 items-center justify-center rounded-full bg-stone-100 text-xs font-semibold text-stone-950">
          {initial}
        </div>
        <div className="hidden min-w-0 sm:block">
          <p className="max-w-32 truncate text-sm font-semibold text-stone-100">{user.name}</p>
          <p className="max-w-32 truncate text-xs text-stone-500">{user.email}</p>
        </div>
        <ChevronDown className="text-stone-500 transition group-open:rotate-180" size={15} />
      </summary>
      <div className="absolute right-0 z-50 mt-2 grid min-w-56 gap-2 rounded-md border border-stone-800 bg-stone-950 p-2 shadow-2xl shadow-black/40">
        <div className="px-2 py-2 sm:hidden">
          <p className="truncate text-sm font-semibold text-stone-100">{user.name}</p>
          <p className="truncate text-xs text-stone-500">{user.email}</p>
        </div>
        <Link
          className="inline-flex items-center gap-2 rounded-md px-3 py-2 text-sm text-stone-300 transition hover:bg-stone-900 hover:text-white"
          href="/settings"
        >
          <Settings size={15} />
          Settings
        </Link>
        <LogoutButton />
      </div>
    </details>
  );
}
