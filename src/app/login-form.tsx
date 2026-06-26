"use client";

import { FormEvent, useState } from "react";
import { ArrowRight } from "lucide-react";

type Mode = "login" | "signup";

export function LoginForm() {
  const [mode, setMode] = useState<Mode>("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setStatus(null);

    const endpoint = mode === "signup" ? "/api/register" : "/api/login";
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(mode === "signup" ? { name, email, password } : { email, password }),
    });

    if (!response.ok) {
      const payload = await response.json().catch(() => ({ error: "Unable to continue." }));
      setStatus(payload.error ?? "Unable to continue.");
      setLoading(false);
      return;
    }

    window.location.href = mode === "signup" ? "/onboarding" : "/dashboard";
  }

  return (
    <form className="grid gap-4" onSubmit={submit}>
      <div className="grid grid-cols-2 gap-2 rounded-md bg-stone-950 p-1">
        {(["login", "signup"] as const).map((item) => (
          <button
            className={
              mode === item
                ? "rounded-md bg-stone-100 px-3 py-2 text-sm font-semibold text-stone-950"
                : "rounded-md px-3 py-2 text-sm font-semibold text-stone-400 transition hover:text-stone-100"
            }
            key={item}
            onClick={() => setMode(item)}
            type="button"
          >
            {item === "login" ? "Sign in" : "Create account"}
          </button>
        ))}
      </div>

      {mode === "signup" ? (
        <label className="grid gap-2 text-sm text-stone-300">
          Name
          <input
            className="rounded-md border border-stone-700 bg-stone-950 px-4 py-3 text-stone-100 outline-none transition placeholder:text-stone-600 focus:border-stone-400"
            onChange={(event) => setName(event.target.value)}
            placeholder="Your name"
            value={name}
          />
        </label>
      ) : null}

      <label className="grid gap-2 text-sm text-stone-300">
        Email
        <input
          className="rounded-md border border-stone-700 bg-stone-950 px-4 py-3 text-stone-100 outline-none transition placeholder:text-stone-600 focus:border-stone-400"
          autoComplete="email"
          onChange={(event) => setEmail(event.target.value)}
          placeholder="you@example.com"
          type="email"
          value={email}
        />
      </label>

      <label className="grid gap-2 text-sm text-stone-300">
        Password
        <input
          className="rounded-md border border-stone-700 bg-stone-950 px-4 py-3 text-stone-100 outline-none transition placeholder:text-stone-600 focus:border-stone-400"
          autoComplete={mode === "login" ? "current-password" : "new-password"}
          onChange={(event) => setPassword(event.target.value)}
          placeholder="Minimum 8 characters"
          type="password"
          value={password}
        />
      </label>

      {status ? <p className="text-sm leading-6 text-stone-400">{status}</p> : null}

      <button
        className="mt-2 inline-flex items-center justify-center gap-2 rounded-md bg-stone-100 px-5 py-3 text-sm font-semibold text-stone-950 transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-60"
        disabled={loading}
        type="submit"
      >
        {loading ? "Preparing the path..." : mode === "signup" ? "Create account" : "Return to the practice"}
        <ArrowRight size={17} />
      </button>
    </form>
  );
}
