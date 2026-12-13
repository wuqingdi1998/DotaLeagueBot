import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const service = readFileSync(
  resolve(process.cwd(), "app/fearless-draft/server/series-service.ts"),
  "utf8",
);
const database = readFileSync(
  resolve(process.cwd(), "app/fearless-draft/server/database.ts"),
  "utf8",
);
const snapshotService = readFileSync(
  resolve(process.cwd(), "app/fearless-draft/server/snapshot-service.ts"),
  "utf8",
);
const agreements = readFileSync(
  resolve(process.cwd(), "app/fearless-draft/server/agreement-service.ts"),
  "utf8",
);
const queue = readFileSync(
  resolve(process.cwd(), "app/fearless-draft/server/queue-service.ts"),
  "utf8",
);
const migration = readFileSync(
  resolve(process.cwd(), "../bot/database/migrations/0061_fearless_draft.sql"),
  "utf8",
);
const agreementMigration = readFileSync(
  resolve(process.cwd(), "../bot/database/migrations/0062_fearless_draft_agreements.sql"),
  "utf8",
);
const route = readFileSync(
  resolve(process.cwd(), "app/api/fearless-draft/route.ts"),
  "utf8",
).replaceAll("\r\n", "\n");
const organizerActions = readFileSync(
  resolve(process.cwd(), "app/components/header/OrganizerProfileActions.tsx"),
  "utf8",
).replaceAll("\r\n", "\n");
const heroGrid = readFileSync(
  resolve(process.cwd(), "app/fearless-draft/components/HeroGrid.tsx"),
  "utf8",
);
const heroModel = readFileSync(
  resolve(process.cwd(), "app/fearless-draft/model/heroes.ts"),
  "utf8",
);

describe("Fearless Draft server safety contract", () => {
  it("locks the map and rejects stale double-click requests", () => {
    expect(database).toContain("FOR UPDATE");
    expect(service).toContain("map.version !== expectedVersion");
    expect(service).toContain("version = version + 1");
  });

  it("requires both players for the next map and expires unanswered end requests", () => {
    expect(agreementMigration).toContain("player1_ready_for_next_map");
    expect(agreementMigration).toContain("player2_ready_for_next_map");
    expect(agreementMigration).toContain("end_requested_at TIMESTAMPTZ");
    expect(agreements).toContain("readiness.shouldAdvance");
    expect(agreements).toContain("DRAFT_END_REQUEST_TTL_MINUTES");
    expect(agreements).toContain("status = 'ABANDONED'");
    expect(route).toContain('case "RESPOND_SERIES_END"');
    expect(route).not.toContain('case "ABANDON_SERIES"');
  });

  it("keeps one action per step and one use per hero at database level", () => {
    expect(migration).toContain("UNIQUE (map_id, step)");
    expect(migration).toContain("UNIQUE (map_id, hero_id)");
  });

  it("stores the server clock anchors instead of timer ticks", () => {
    expect(migration).toContain("step_started_at TIMESTAMPTZ");
    expect(migration).toContain("player1_reserve_seconds");
    expect(migration).not.toContain("timer_tick");
  });

  it("derives the acting player from the signed-in session", () => {
    expect(route).toContain("const user = await requireSession()");
    expect(route).toContain("selectDraftHero(\n          user.discordId");
    expect(route).not.toContain("command.playerId");
  });

  it("reuses the shared hero catalog and links to Fearless Draft from the organizer menu", () => {
    expect(heroGrid).toContain("FEARLESS_DRAFT_HEROES");
    expect(heroModel).toContain("COMPENDIUM_HEROES.map");
    expect(heroModel).toContain("disabledCaptainModeHeroIds");
    expect(organizerActions).toMatch(/Fearless Draft\s+<FiCrosshair/);
    expect(organizerActions).toContain('href="/fearless-draft"');
  });

  it("stores the current player's highlight for timeout fallback and team preview", () => {
    expect(route).toContain('case "HIGHLIGHT_HERO"');
    expect(service).toContain("highlightDraftHero");
    expect(service).toContain("map.preview_hero_id");
    expect(database).toContain("preview_hero_id::int");
    expect(snapshotService).toContain("previewHeroId: map.preview_hero_id");
    expect(snapshotService).toContain("canViewDraftHeroPreview");
  });

  it("uses one cryptographically random thousand-segment toss for maps one and three", () => {
    expect(queue).toContain("randomCoinTossResult");
    expect(agreements).toContain("randomCoinTossResult");
    expect(queue).toContain("coin_toss_segment");
    expect(agreements).toContain("coin_toss_segment");
    expect(queue).not.toContain("players[randomInt(players.length)]");
    expect(agreements).not.toContain("players[randomInt(players.length)]");
  });
});
