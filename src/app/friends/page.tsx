import { ShieldCheck, Users } from "lucide-react";
import { ShugyoPath } from "@/components/journey-visuals";
import { PageFrame, Panel } from "@/components/page-frame";
import { getCurrentUser } from "@/lib/current-user";
import { friends } from "@/lib/mock-data";

export default async function FriendsPage() {
  const user = await getCurrentUser();

  return (
    <PageFrame
      eyebrow="Companions"
      title="Share the path without exposing everything."
      description="Friend sharing is privacy-aware: users choose which parts of training, recovery, nourishment, pursuits, and Misogi preparation others may witness."
    >
      <div className="grid gap-6 lg:grid-cols-[0.85fr_1.15fr]">
        <ShugyoPath>
          <p className="text-sm leading-6 text-stone-400">
            Companions are not here to judge a tally. They help make the return visible.
          </p>
        </ShugyoPath>

        <Panel title="Shared witness" eyebrow="People on the path">
          <div className="grid gap-4 lg:grid-cols-3">
            {user ? (
              <div className="rounded-md border border-stone-800 bg-stone-950 p-4 text-sm leading-6 text-stone-500 lg:col-span-3">
                No companions are connected yet. When sharing is enabled, this space will show real people and only the signals you choose to reveal.
              </div>
            ) : friends.map((friend) => (
              <div className="rounded-md border border-stone-800 bg-stone-950 p-4" key={friend.name}>
                <Users className="mb-4 text-stone-300" size={18} />
                <p className="text-lg font-semibold text-stone-100">{friend.name}</p>
                <p className="mt-3 text-sm text-stone-400">{friend.status}</p>
                <p className="mt-2 text-sm text-stone-500">{friend.signal}</p>
                <p className="mt-5 w-fit rounded-md bg-stone-800 px-3 py-2 text-xs text-stone-300">{friend.shared}</p>
              </div>
            ))}
          </div>
        </Panel>
      </div>

      <div className="mt-6">
        <Panel title="Privacy remains part of the discipline" eyebrow="Boundary">
          <div className="flex gap-3 rounded-md border border-stone-800 bg-stone-950 p-4">
            <ShieldCheck className="mt-0.5 shrink-0 text-stone-300" size={18} />
            <p className="text-sm leading-6 text-stone-300">
              Sharing should encourage reflection and consistency without exposing private raw data
              or creating pressure to perform for others.
            </p>
          </div>
        </Panel>
      </div>
    </PageFrame>
  );
}
