import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { build } from "vite";

const root = new URL("../", import.meta.url);
const bundle = await build({
  configFile: false,
  root: fileURLToPath(root),
  logLevel: "error",
  resolve: { alias: { "@": fileURLToPath(root) } },
  define: { "process.env.NODE_ENV": JSON.stringify("production") },
  build: {
    write: false,
    lib: {
      entry: fileURLToPath(new URL("tests/hall-of-fame-browser.tsx", root)),
      formats: ["iife"],
      name: "HallOfFameCheck",
    },
  },
});
const { code } = bundle[0].output[0];

function loadCss(url) {
  return readFileSync(url, "utf8").replace(/@import "(.*?)";/g, (_, path) =>
    path.startsWith(".") ? loadCss(new URL(path, url)) : "",
  );
}

const css = loadCss(new URL("app/globals.css", root)) +
  loadCss(new URL("app/styles/player-directory-route.css", root));
const server = createServer((request, response) => {
  if (request.url === "/preview.js") {
    response.setHeader("Content-Type", "text/javascript");
    response.end(code);
  } else if (request.url.startsWith("/fonts/")) {
    response.setHeader("Content-Type", "font/ttf");
    response.end(readFileSync(new URL(`public${request.url}`, root)));
  } else {
    response.setHeader("Content-Type", "text/html; charset=utf-8");
    // Next.js references process.env, which is normally injected by its bundler.
    response.end(`<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><style>${css}</style><div id="root"></div><script>globalThis.process = { env: {} };</script><script src="/preview.js"></script>`);
  }
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
let browser;
try {
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || undefined,
    ignoreDefaultArgs: ["--hide-scrollbars"],
  });
  for (const [width, height] of [[1830, 900], [1440, 900], [450, 900], [414, 896], [393, 852], [320, 740]]) {
    const page = await browser.newPage({ viewport: { width, height }, hasTouch: width < 600 });
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(`http://127.0.0.1:${server.address().port}/`);
    const scroll = page.getByRole("region", { name: "Прокрутка сезонных турниров", exact: true });
    const latest = page.getByRole("link", { name: "Linken's Sphere Esports League Cup Season 9", exact: true });
    await latest.waitFor({ timeout: 5000 }).catch((error) => {
      assert.deepEqual(errors, []);
      throw error;
    });
    assert.equal(await scroll.count(), 1, "The headers and medals need one common scroll region");
    const result = await scroll.evaluate(async (node) => {
      const header = node.querySelector(".hall-season-tournament:last-child");
      const medal = node.querySelector(".hall-season-row.hall-panel-row .hall-season-medal:last-child");
      const table = node.closest(".hall-medal-grid");
      const playerPanel = table.querySelector(".hall-player-panel");
      const totalsPanel = table.querySelector(".hall-totals-panel");
      const playerBounds = playerPanel.getBoundingClientRect();
      const totalsBounds = totalsPanel.getBoundingClientRect();
      const scrollBounds = node.getBoundingClientRect();
      const scrollbarInSeasonPanel = Math.abs(scrollBounds.left - playerBounds.right) <= 1
        && Math.abs(scrollBounds.right - totalsBounds.left) <= 1;
      const firstMedalRow = medal.parentElement.getBoundingClientRect();
      const firstPlayerRow = playerPanel.querySelector(".hall-panel-row").getBoundingClientRect();
      const firstTotalsRow = totalsPanel.querySelector(".hall-panel-row").getBoundingClientRect();
      const rowsAligned = Math.max(
        Math.abs(firstMedalRow.top - firstPlayerRow.top),
        Math.abs(firstMedalRow.top - firstTotalsRow.top),
      ) <= 1;
      const initialLeft = node.scrollLeft;
      const maxTravel = node.scrollWidth - node.clientWidth;
      const initialPlayerLeft = playerPanel.getBoundingClientRect().left;
      const initialTotalsRight = totalsPanel.getBoundingClientRect().right;
      const startsAtLatest = header.getBoundingClientRect().right <= totalsPanel.getBoundingClientRect().left + 1
        && header.getBoundingClientRect().left >= playerPanel.getBoundingClientRect().right - 1;
      const label = document.createRange();
      label.selectNodeContents(header);
      const labelBounds = label.getBoundingClientRect();
      const headerBounds = header.getBoundingClientRect();
      const fitsHeading = labelBounds.top >= headerBounds.top && labelBounds.bottom <= headerBounds.bottom;
      let maxMisalignment = 0;
      let maxPanelMovement = 0;
      for (const fraction of [0.75, 0.2, 0.94, 0.42, 1]) {
        node.scrollLeft = -maxTravel * fraction;
        await new Promise(requestAnimationFrame);
        maxMisalignment = Math.max(maxMisalignment, Math.abs(header.getBoundingClientRect().left - medal.getBoundingClientRect().left));
        maxPanelMovement = Math.max(maxPanelMovement,
          Math.abs(initialPlayerLeft - playerPanel.getBoundingClientRect().left),
          Math.abs(initialTotalsRight - totalsPanel.getBoundingClientRect().right));
      }
      const first = node.querySelector(".hall-season-tournament");
      const canReachFirst = first.getBoundingClientRect().left >= playerPanel.getBoundingClientRect().right - 1;
      node.scrollLeft = 0;
      return {
        initialLeft, startsAtLatest, fitsHeading, canReachFirst,
        maxMisalignment, maxPanelMovement, maxTravel,
        scrollbarInSeasonPanel, rowsAligned,
        playerWidth: playerBounds.width,
        tableWidth: table.getBoundingClientRect().width,
      };
    });
    assert.ok(result.scrollbarInSeasonPanel, "The scrollbar must end at the sides of the tournament panel");
    assert.ok(result.rowsAligned, "Tournament medals, player names and totals must share a baseline");
    if (width >= 1000) {
      const expectedPlayerWidth = Math.min(380, Math.max(260, result.tableWidth * 0.205));
      assert.ok(Math.abs(result.playerWidth - expectedPlayerWidth) <= 1, "The player panel should leave more room for tournaments");
    }
    assert.ok(result.maxTravel > 0 && result.startsAtLatest, `${width}px: initial position ${JSON.stringify(result)}`);
    assert.ok(result.fitsHeading, `${width}px: the newest tournament name should fit its heading`);
    assert.equal(result.initialLeft, 0, "The newest end should be visible at first layout");
    assert.ok(result.canReachFirst, "Earlier tournaments must stay reachable");
    assert.ok(result.maxMisalignment <= 1, `${width}px: header and medal drifted by ${result.maxMisalignment}px`);
    assert.ok(result.maxPanelMovement <= 1, `${width}px: names or totals moved with the season columns`);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "Only the table should scroll horizontally");
    if (width >= 600) {
      const bounds = await scroll.boundingBox();
      const seasons = await scroll.locator(".hall-season-panel").boundingBox();
      assert.ok(seasons.y > bounds.y, "The native scrollbar should be inside the tournament panel above its headings");
      const x = bounds.x + bounds.width - 18;
      const y = (bounds.y + seasons.y) / 2;
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x - bounds.width / 3, y, { steps: 6 });
      await page.mouse.up();
    } else {
      const bounds = await latest.boundingBox();
      const client = await page.context().newCDPSession(page);
      const x = bounds.x + 8;
      const y = bounds.y + bounds.height / 2;
      await client.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
      for (const distance of [20, 40, 65]) {
        await client.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: x + distance, y }] });
      }
      await client.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    }
    await page.waitForFunction(() => document.querySelector(".hall-medal-scroll").scrollLeft < -20);
    await page.getByRole("searchbox").fill("Игрок 24");
    assert.equal(await scroll.locator(".hall-season-row.hall-panel-row").count(), 1);
    assert.equal(await page.locator(".hall-player-row.hall-panel-row").count(), 1);
    assert.deepEqual(errors, []);
    await page.close();
  }
} finally {
  await browser?.close();
  server.close();
}
