"use client";

import { FearlessDraftScreen } from "@/app/fearless-draft/FearlessDraftScreen";
import { useFearlessDraft } from "@/app/fearless-draft/hooks/useFearlessDraft";
import type { FearlessDraftSnapshot } from "@/app/fearless-draft/model/snapshot";

export function DraftBroadcast({ initialDraft, matchId }: {
  initialDraft: FearlessDraftSnapshot;
  matchId: number;
}) {
  const controller = useFearlessDraft(initialDraft, matchId);
  return (
    <main className="season-room-page">
      <section className="season-room-draft">
        {controller.snapshot.series ? (
          <FearlessDraftScreen initialSnapshot={initialDraft} controller={controller}
            canAdvanceToNextMap={false} />
        ) : (
          <p role="status">{controller.error || "Ожидаем начала драфта…"}</p>
        )}
      </section>
    </main>
  );
}
