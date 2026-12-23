import assert from "node:assert/strict";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { fileURLToPath } from "node:url";
import { build } from "vite";
import { chromium } from "playwright";

const root = new URL("../", import.meta.url);
const directory = new URL(".data/development-site/", root);
mkdirSync(directory, { recursive: true });
writeFileSync(new URL("link.js", directory), `import { createElement } from "react"; export default props => createElement("a", props);`);
writeFileSync(new URL("image.js", directory), `import { createElement } from "react"; export default ({ priority, unoptimized, fill, preload, ...props }) => createElement("img", props);`);
await build({
  configFile: false, root: fileURLToPath(root), logLevel: "error",
  resolve: { alias: {
    "next/link": fileURLToPath(new URL("link.js", directory)),
    "next/image": fileURLToPath(new URL("image.js", directory)),
    "next/navigation": fileURLToPath(new URL("tests/development-browser-navigation.ts", root)),
    "@": fileURLToPath(root),
  } },
  define: { "process.env.NODE_ENV": JSON.stringify("production"), "process.env": "{}" },
  build: {
    outDir: fileURLToPath(new URL("bundle/", directory)), emptyOutDir: true,
    lib: { entry: fileURLToPath(new URL("tests/development-browser.tsx", root)), formats: ["iife"], name: "DevelopmentCheck", fileName: () => "preview.js" },
  },
});
const css = [
  "01-foundation.css", "02-site-header.css", "02-site-header-responsive.css",
  "02-header-navigation.css", "10-community-home.css", "11-tournament-directory.css", "10-public-mobile-density.css", "02-header-brand.css", "07-tournament-dialogs.css", "07-organizer-password.css",
  "08-auth-page.css", "03-development-site.css", "64-season-overview.css",
  "65-season-secondary-overview.css", "season-results.css", "62-season-calendar.css",
  "62-season-calendar-today.css", "10-community-reskin.css", "dev-typography.css",
]
  .map(name => readFileSync(new URL(`app/styles/${name}`, root), "utf8")).join("\n");
const server = createServer((request, response) => {
  if (request.url === "/preview.js") {
    response.setHeader("content-type", "text/javascript");
    response.end(readFileSync(new URL("bundle/preview.js", directory)));
  } else if (request.url.startsWith("/fonts/") || request.url.endsWith("-logo.png")) {
    response.end(readFileSync(new URL(`public${request.url}`, root)));
  } else {
    response.setHeader("content-type", "text/html; charset=utf-8");
    response.end(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>${css}</style><div id="root"></div><script src="/preview.js"></script>`);
  }
});
await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || undefined });
try {
  for (const [width, height] of [[1366, 768], [393, 852]]) {
    const page = await browser.newPage({ viewport: { width, height } });
    page.on("pageerror", error => console.error(error));
    let status = "ahead";
    await page.route("**/api/development/changes", route => status === "failure"
      ? route.fulfill({ status: 401, json: { error: "Войдите" } })
      : route.fulfill({ json: {
        developmentRevision: "a".repeat(40), productionRevision: "b".repeat(40), status,
        changes: status === "ahead" ? Array.from({ length: 20 }, (_, index) => ({
          revision: String(index), title: `Обновление ${index + 1}: проверка матчей и календаря перед публикацией`, createdAt: "2026-10-28",
        })) : [],
      } }));
    await page.goto(`http://127.0.0.1:${server.address().port}`);
    const button = page.getByRole("button", { name: "Отличия тестового сайта от основного" });
    await button.click();
    await page.getByRole("heading", { name: "Подготовлено обновлений: 20" }).waitFor();
    const dialog = page.getByRole("dialog");
    assert.equal(await dialog.locator("li").count(), 20);
    const bounds = await dialog.boundingBox();
    assert.ok(bounds.x >= 0 && bounds.x + bounds.width <= width + 1);
    assert.ok(bounds.y >= 0 && bounds.y + bounds.height <= height + 1);
    assert.equal(await dialog.evaluate(element => element.scrollWidth > element.clientWidth), false);
    await page.screenshot({ path: fileURLToPath(new URL(`changes-${width}.png`, directory)) });
    await page.keyboard.press("Escape");
    assert.equal(await dialog.isVisible(), false);
    for (status of ["equal", "unavailable", "failure"]) {
      await button.click();
      const message = status === "equal" ? "Версии совпадают." : status === "unavailable" ? "Точное сравнение недоступно." : "Не удалось загрузить отличия.";
      await dialog.getByText(message, { exact: false }).waitFor();
      assert.equal(await dialog.locator("li").count(), 0);
      await page.getByRole("button", { name: "Закрыть отличия" }).click();
    }
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    await page.screenshot({ path: fileURLToPath(new URL(`login-${width}.png`, directory)) });
    await page.close();
    console.log(`Development login and release comparison verified at ${width} × ${height}`);
  }
  for (const [width, height] of [[1900, 870], [1366, 768], [768, 1024], [393, 852]]) {
    const page = await browser.newPage({ viewport: { width, height } });
    page.on("pageerror", error => console.error(error));
    page.setDefaultTimeout(7500);
    const origin = `http://127.0.0.1:${server.address().port}`;
    await page.route("**/api/development/changes", (route) => route.fulfill({ json: {
      developmentRevision: "a".repeat(40), productionRevision: "b".repeat(40), status: "ahead", changes: [],
    } }));
    await page.goto(`${origin}/season`);
    await page.getByRole("heading", { name: "9-й сезон завершён" }).waitFor();
    await page.getByRole("link", { name: "Linka", exact: true }).waitFor();
    const heading = page.getByRole("heading", { name: "9-й сезон завершён" });
    await page.waitForFunction(() => document.body.dataset.siteTypography === "unbounded");
    assert.ok(await page.evaluate(async () => (await document.fonts.load('600 18px "Unbounded Site"', "Сезон")).length > 0));
    assert.deepEqual(await heading.evaluate(node => {
      const style = getComputedStyle(node);
      return [style.fontFamily.includes("Unbounded Site"), style.fontWeight];
    }), [true, "600"]);
    assert.equal(await page.locator(".season-placement p").first().evaluate(node => getComputedStyle(node).fontWeight), "400");
    const wordmark = page.locator(".brand-linka strong");
    await wordmark.waitFor();
    assert.equal(await wordmark.textContent(), "Linka");
    assert.ok(await page.evaluate(async () => (await document.fonts.load('800 18px Unbounded', 'Linka')).length > 0));
    assert.ok(await wordmark.evaluate(node => node.scrollWidth <= node.clientWidth));
    const logo = page.locator(".brand-linka img");
    assert.equal(await logo.getAttribute("src"), "/linka-site-logo.png");
    assert.ok(await logo.evaluate(node => node.complete && node.naturalWidth > 0));
    assert.equal(await page.getByRole("link", { name: "Открыть кубок" }).getAttribute("href"), "/tournaments/league-cup-season-9");
    assert.equal(await page.locator(".season-primary-grid .season-placement.is-winner").count(), 3);
    const leaguePlacements = page.locator(".season-league-card .season-placement");
    assert.deepEqual(await leaguePlacements.locator(".season-placement-heading > span:first-child").allTextContents(), [
      "1-е место · Верхний финал", "2-е место · Верхний финал",
      "1-е место · Нижний финал", "2-е место · Нижний финал",
    ]);
    for (const placement of await leaguePlacements.all()) {
      assert.equal(await placement.locator('a[href^="/players/"]').count(), 5);
    }
    const cupPlacements = page.locator(".season-cup-card .season-placement");
    for (const placement of await cupPlacements.all()) {
      assert.equal(await placement.locator('a[href^="/players/"]').count(), 6);
    }
    assert.equal(await cupPlacements.getByRole("link", { name: "Открыть профиль игрока DiroJu" }).getAttribute("href"), "/players/922814738");
    const profileLinks = page.locator('.season-primary-grid .season-placement a[href^="/players/"]');
    assert.equal(await profileLinks.count(), 38);
    assert.ok(await profileLinks.evaluateAll(links => links.every(link => {
      const style = getComputedStyle(link);
      const rosterStyle = getComputedStyle(link.parentElement);
      const teamStyle = getComputedStyle(link.closest(".season-placement").querySelector(".season-placement-heading strong"));
      return style.textDecorationLine === "none"
        && style.color === rosterStyle.color
        && parseFloat(style.fontSize) <= parseFloat(teamStyle.fontSize);
    })));
    const fastCups = page.locator(".season-fast-cup-results article");
    assert.equal(await fastCups.count(), 3);
    for (const card of await fastCups.all()) {
      assert.equal(await card.locator(".season-placement").count(), 3);
      assert.equal(await card.locator(".season-placement-prize").count(), 1);
    }
    const cardsFit = await fastCups.evaluateAll((cards, isSingleRow) => {
      const row = cards[0].parentElement.getBoundingClientRect();
      const bounds = cards.map(card => card.getBoundingClientRect());
      return isSingleRow
        ? bounds.every(card => card.top === bounds[0].top)
          && Math.abs(bounds[0].left - row.left) <= 1
          && Math.abs(bounds.at(-1).right - row.right) <= 1
          && bounds.every((card, index) => !index || card.left >= bounds[index - 1].right)
        : bounds.every((card, index) => Math.abs(card.width - row.width) <= 1
          && (!index || card.top >= bounds[index - 1].bottom));
    }, width > 760);
    assert.ok(cardsFit);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    await page.screenshot({ fullPage: true, path: fileURLToPath(new URL(`season-${width}.png`, directory)) });
    await leaguePlacements.getByRole("link", { name: "Открыть профиль игрока Fayde" }).click();
    await page.waitForURL(`${origin}/players/1072025211`);
    await page.goBack();

    const changes = page.getByRole("button", { name: "Отличия тестового сайта от основного" });
    await changes.click();
    await page.getByRole("button", { name: "Вернуть прежние шрифты" }).click();
    await page.keyboard.press("Escape");
    assert.ok(await heading.evaluate(node => getComputedStyle(node).fontFamily.includes("5ka Sans Design")));
    await page.reload();
    await page.waitForFunction(() => document.body.dataset.siteTypography === "legacy");
    await changes.click();
    await page.getByRole("button", { name: "Включить шрифт Unbounded" }).click();
    await page.getByRole("button", { name: "Вернуть прежний логотип и название" }).click();
    await page.keyboard.press("Escape");
    await page.getByRole("link", { name: "Linken's Sphere Esports", exact: true }).waitFor();
    await page.getByRole("link", { name: "Смотреть календарь" }).click();
    await page.getByRole("heading", { name: "Календарь зимнего межсезонья" }).waitFor();
    assert.deepEqual(await page.getByRole("grid").evaluateAll(nodes => nodes.map(node => node.getAttribute("aria-label"))),
      ["Декабрь 2026", "Январь 2027", "Февраль 2027"]);
    assert.equal(await page.locator(".calendar-event-fill, .calendar-period-outline").count(), 0);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    await page.screenshot({ fullPage: true, path: fileURLToPath(new URL(`winter-${width}.png`, directory)) });
    await page.getByRole("link", { name: "Linken's Sphere Esports", exact: true }).waitFor();
    await changes.click();
    await page.getByRole("button", { name: "Показать Linka" }).click();
    await page.keyboard.press("Escape");
    await page.getByRole("link", { name: "Linka", exact: true }).waitFor();
    await page.route("https://cdn.cloudflare.steamstatic.com/**", route => route.abort());
    await page.goto(`${origin}/home`);
    const homeTitle = page.getByRole("heading", { name: "Турниры по Dota 2" });
    await homeTitle.waitFor();
    await page.evaluate(() => document.fonts.ready);
    assert.ok(await homeTitle.evaluate(node => {
      const section = node.closest("section").getBoundingClientRect();
      return node.getBoundingClientRect().right <= section.right
        && Array.from(node.children).every(child => child.scrollWidth <= child.clientWidth);
    }));
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    await page.screenshot({ fullPage: true, path: fileURLToPath(new URL(`typography-home-${width}.png`, directory)) });
    await page.close();
    console.log(`Season, calendar, home and typography rollback verified at ${width} × ${height}`);
  }
} finally {
  await browser.close();
  server.close();
}
