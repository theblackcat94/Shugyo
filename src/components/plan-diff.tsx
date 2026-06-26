export function PlanDiff({
  originalPractice,
  todayPractice,
  shifted,
}: {
  originalPractice?: string | null;
  todayPractice?: string | null;
  shifted?: string | null;
}) {
  if (!originalPractice || !todayPractice || originalPractice === todayPractice || shifted === "unchanged") {
    return null;
  }

  return (
    <div className="rounded-md border border-stone-800 bg-stone-950 p-4">
      <p className="text-xs uppercase tracking-[0.18em] text-stone-500">The path adjusted</p>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div>
          <p className="text-xs text-stone-600">Original path</p>
          <p className="mt-1 text-sm text-stone-400">{originalPractice}</p>
        </div>
        <div>
          <p className="text-xs text-stone-600">Today&apos;s path</p>
          <p className="mt-1 text-sm text-stone-200">{todayPractice}</p>
        </div>
      </div>
      {shifted && shifted !== "unchanged" ? (
        <p className="mt-3 text-sm leading-6 text-stone-500">{shifted}</p>
      ) : null}
    </div>
  );
}
