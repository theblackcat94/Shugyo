import Link from "next/link";
import { getCurrentUser } from "@/lib/current-user";

export async function DemoPathBanner() {
  try {
    const user = await getCurrentUser();

    if (user) {
      return null;
    }
  } catch {
    return null;
  }

  return (
    <div className="border-b border-amber-900/40 bg-amber-950/30 px-4 py-3 text-center text-sm text-amber-100/90">
      You are walking a demo path with sample signals.{" "}
      <Link className="font-semibold underline underline-offset-4" href="/">
        Sign in
      </Link>{" "}
      to connect your own practice.
    </div>
  );
}
