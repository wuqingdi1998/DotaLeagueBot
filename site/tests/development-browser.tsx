import React from "react";
import { createRoot } from "react-dom/client";
import { DevelopmentInfoButton } from "@/app/components/development/DevelopmentInfoButton";
import { DevelopmentBrandProvider } from "@/app/components/development/DevelopmentBrand";
import { DevelopmentLoginScreen } from "@/app/components/development/DevelopmentLoginScreen";
import { CommunityHome } from "@/app/home/sections/CommunityHome";
import { SiteHeader } from "@/app/components/SiteHeader";
import { SeasonOverviewPage } from "@/app/season/sections/SeasonOverviewPage";
import { SeasonCalendarPage } from "@/app/calendar/sections/SeasonCalendarPage";
import { winterCalendar } from "@/lib/season-calendar";

const pathname = window.location.pathname;
const isLogin = pathname === "/";
const isCalendar = pathname === "/calendar";
const isHome = pathname === "/home";

createRoot(document.getElementById("root")!).render(
  <DevelopmentBrandProvider isEnabled>
    <DevelopmentInfoButton />
    {isLogin ? (
      <DevelopmentLoginScreen returnTo="/" />
    ) : (
      <main className={`site-shell platform-shell${isHome ? " community-shell" : ""}`} data-theme="dark">
        <SiteHeader theme="dark" setTheme={() => {}} user={null} />
        {isHome ? <CommunityHome events={[]} /> : isCalendar ? (
          <SeasonCalendarPage currentMoscowDate="2026-12-23" initialEvents={[]} schedule={winterCalendar} isOrganizer={false} />
        ) : (
          <SeasonOverviewPage currentMoscowDate="2026-12-23" isSeasonComplete isOrganizer={false} tournamentLinks={{}} />
        )}
      </main>
    )}
  </DevelopmentBrandProvider>,
);
