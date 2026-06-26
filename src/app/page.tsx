import Link from "next/link";
import { ArrowRight, Lock, Mountain, ShieldCheck } from "lucide-react";
import { LoginForm } from "./login-form";

export default function LoginPage() {
  return (
    <main className="grain min-h-screen overflow-x-hidden bg-[#080808] px-5 py-5 text-stone-100 sm:px-8 lg:px-10">
      <section className="mx-auto grid min-h-[calc(100vh-2.5rem)] w-full max-w-7xl items-center gap-10 lg:grid-cols-[0.95fr_1.05fr]">
        <div className="max-w-xl">
          <div className="mb-8 flex items-center gap-3">
            <div className="flex size-11 items-center justify-center rounded-md border border-stone-500 bg-stone-950 text-stone-100">
              <Mountain size={20} />
            </div>
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.24em]">Shugyo</p>
              <p className="text-xs text-stone-500">Practice, refinement, transformation.</p>
            </div>
          </div>

          <p className="text-xs uppercase tracking-[0.24em] text-stone-500">Daily practice</p>
          <h1 className="mt-4 text-5xl font-semibold leading-[1.02] tracking-tight text-white sm:text-7xl">
            Return to the practice.
          </h1>
          <p className="mt-6 max-w-lg text-base leading-8 text-stone-400 sm:text-lg">
            A quiet companion for daily discipline, steady refinement, and the annual challenge
            that changes how you understand yourself.
          </p>

          <div className="mt-8 grid gap-3 sm:flex">
            <Link
              className="inline-flex items-center justify-center gap-2 rounded-md bg-stone-100 px-5 py-3 text-sm font-semibold text-stone-950 transition hover:bg-white"
              href="/dashboard"
            >
              Walk the path
              <ArrowRight size={17} />
            </Link>
            <Link
              className="inline-flex items-center justify-center gap-2 rounded-md border border-stone-700 bg-stone-950 px-5 py-3 text-sm font-semibold text-stone-100 transition hover:bg-stone-900"
              href="/onboarding"
            >
              Prepare the foundation
            </Link>
          </div>
        </div>

        <div className="ink-panel rounded-lg p-5 sm:p-6">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <p className="text-xs uppercase tracking-[0.22em] text-stone-500">Practice room</p>
                <h2 className="mt-2 text-2xl font-semibold text-stone-50">Begin again</h2>
              </div>
              <Lock className="text-stone-300" size={22} />
            </div>

            <LoginForm />

            <div className="mt-6 rounded-md border border-stone-800 bg-stone-950 p-4">
              <div className="flex gap-3">
                <ShieldCheck className="mt-0.5 shrink-0 text-stone-300" size={18} />
                <p className="text-sm leading-6 text-stone-400">
                  Demo data remains available before sign-in. After account creation, the path
                  begins with your own practice, signals, and reflections.
                </p>
              </div>
            </div>
          </div>
      </section>
    </main>
  );
}
