import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { chromium } from "playwright";

const root = new URL("../", import.meta.url);
const css = ["01-foundation.css", "10-community-reskin.css"].map((name) =>
  readFileSync(new URL("app/styles/" + name, root), "utf8")).join("\n");
const eventRows = ["Предновогодний шоуматч", "LS CS 2 Wingman", "LS CD Fastcup #8",
  "Открытый турнир для участников сообщества", "Зимний турнир", "Финал лиги"]
  .map((title, index) => `<li><a href="/calendar"><span class="community-event-date">${index + 3} января</span><span>${title}</span><span aria-hidden="true">↗</span></a></li>`)
  .join("");
const server = createServer((_request, response) => {
  response.setHeader("content-type", "text/html; charset=utf-8");
  response.end(`
    <!doctype html><meta name="viewport" content="width=device-width,initial-scale=1">
    <style>${css}</style>
    <main class="site-shell platform-shell community-shell" data-theme="dark">
      <header style="height:74px;flex-shrink:0">Шапка сайта</header>
      <div class="community-home">
        <div class="community-home-main">
          <section class="community-intro">
            <div><h1>Турниры <span>по Dota 2</span></h1><p class="community-hero-copy">Любительские турниры<br>для игроков от "Героя"</p></div>
            <div class="community-hero-actions"><a class="community-calendar-link" href="/calendar">Смотреть календарь</a></div>
          </section>
          <section class="community-schedule"><h2>Ближайшие события</h2><ul class="community-event-list">${eventRows}</ul></section>
        </div>
        <div class="community-shortcuts"><a href="/tournaments/league-season-9">Сезонная лига</a><a href="/tournaments/league-cup-season-9">Кубок лиги</a></div>
      </div>
    </main>`);
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || undefined });

try {
  for (const [width, height] of [[1900, 952], [1366, 768], [761, 740], [393, 852], [320, 740]]) {
    const page = await browser.newPage({ viewport: { width, height } });
    await page.goto("http://127.0.0.1:" + server.address().port);
    for (const theme of ["light", "dark"]) {
      await page.locator("main").evaluate((node, theme) => { node.dataset.theme = theme; }, theme);
      const box = await page.evaluate(() => {
        const rect = (selector) => document.querySelector(selector).getBoundingClientRect().toJSON();
        return {
          header: rect("header"), intro: rect(".community-intro"), schedule: rect(".community-schedule"),
          shortcuts: rect(".community-shortcuts"), shell: rect("main"),
          events: rect(".community-event-list"),
          scroll: document.documentElement.scrollWidth,
        };
      });
      const same = (a, b) => Math.abs(a - b) <= 1;
      assert.ok(same(box.intro.left, box.shell.left) && same(box.intro.top, box.header.bottom));
      assert.ok(same(box.shortcuts.bottom, box.shell.bottom));
      assert.ok(box.scroll <= width);
      assert.equal(await page.locator(".community-event-list li").count(), 6);
      assert.ok(box.events.bottom <= box.schedule.bottom);
      if (width > 760) {
        assert.ok(same(box.intro.right, box.schedule.left) && same(box.intro.bottom, box.shortcuts.top));
      } else {
        assert.ok(same(box.intro.right, box.shell.right) && same(box.intro.bottom, box.schedule.top));
      }
      assert.equal(await page.locator("footer").count(), 0);
    }
    await page.close();
  }
  console.log("Home fills the area from navigation to shortcuts without a footer on desktop and phones.");
} finally {
  await browser.close();
  server.close();
}
