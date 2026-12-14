import { createRoot } from "react-dom/client";
import { HallOfFameTable } from "../app/hall-of-fame/HallOfFameTable";
import type { HallOfFamePlayer, HallOfFameTournament } from "../lib/hall-of-fame";

const tournaments: HallOfFameTournament[] = Array.from({ length: 9 }, (_, index) => [
  { slug: `league-season-${index + 1}`, name: `Linken's Sphere Esports League Season ${index + 1}` },
  { slug: `league-cup-season-${index + 1}`, name: `Linken's Sphere Esports League Cup Season ${index + 1}` },
]).flat().map((tournament, index) => ({ ...tournament, id: String(index + 1) }));

const players: HallOfFamePlayer[] = Array.from({ length: 24 }, (_, index) => ({
  identityId: String(index + 1),
  dotaId: String(index + 10),
  isArchive: index === 1,
  nickname: `Игрок ${index + 1}`,
  avatarUrl: null,
  medals: { gold: 2, silver: 0, bronze: 0 },
  tournamentMedals: { 1: "gold", 18: "gold" },
}));

createRoot(document.getElementById("root")!).render(
  <main className="site-shell platform-shell" data-theme="dark">
    <header className="site-header platform-header" />
    <section className="hall-content hall-of-fame-content">
      <HallOfFameTable players={players} tournaments={tournaments} />
    </section>
  </main>,
);
