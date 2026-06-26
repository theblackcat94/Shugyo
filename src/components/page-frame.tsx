import Link from "next/link";
import { Mountain } from "lucide-react";
import { AccountMenu } from "@/components/account-menu";

const navItems = [
  ["Path", "/dashboard"],
  ["Practice", "/command"],
  ["Refinement", "/plan"],
  ["Sleep", "/sleep"],
  ["Food", "/food"],
  ["Friends", "/friends"],
  ["Misogi", "/misogi"],
] as const;

export function PageFrame({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow: string;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <main className="grain min-h-screen overflow-x-hidden bg-[#080808] px-5 py-5 text-stone-100 sm:px-8 lg:px-10">
      <div className="mx-auto w-full max-w-7xl">
        <nav className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
          <Link className="flex items-center gap-3" href="/">
            <div className="flex size-10 items-center justify-center rounded-md border border-stone-500 bg-stone-950 text-stone-100">
              <Mountain size={19} />
            </div>
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.24em]">Shugyo</p>
              <p className="text-xs text-stone-400">The daily practice of becoming.</p>
            </div>
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex flex-wrap gap-2">
              {navItems.map(([label, href]) => (
                <Link
                  className="rounded-md border border-stone-800 bg-stone-950 px-3 py-2 text-sm text-stone-300 transition hover:bg-stone-900 hover:text-white"
                  href={href}
                  key={href}
                >
                  {label}
                </Link>
              ))}
            </div>
            <AccountMenu />
          </div>
        </nav>

        <header className="py-12 sm:py-16">
          <p className="text-xs uppercase tracking-[0.22em] text-stone-500">{eyebrow}</p>
          <h1 className="mt-3 max-w-4xl text-4xl font-semibold tracking-tight text-white sm:text-6xl">
            {title}
          </h1>
          <p className="mt-5 max-w-3xl text-base leading-8 text-stone-400 sm:text-lg">{description}</p>
        </header>

        {children}
      </div>
    </main>
  );
}

export function Panel({
  title,
  children,
  tone = "dark",
  eyebrow,
}: {
  title: string;
  children: React.ReactNode;
  tone?: "dark" | "light";
  eyebrow?: string;
}) {
  const className =
    tone === "light"
      ? "paper-panel rounded-lg p-5"
      : "ink-panel rounded-lg p-5";

  return (
    <section className={className}>
      {eyebrow ? (
        <p className={tone === "light" ? "mb-2 text-xs uppercase tracking-[0.18em] text-stone-600" : "mb-2 text-xs uppercase tracking-[0.18em] text-stone-500"}>
          {eyebrow}
        </p>
      ) : null}
      <h2 className={tone === "light" ? "text-xl font-semibold text-stone-950" : "text-xl font-semibold text-stone-50"}>
        {title}
      </h2>
      <div className="mt-5">{children}</div>
    </section>
  );
}
