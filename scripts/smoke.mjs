// F-07 浏览器冒烟:npm run build && npx next start -p 3111 后,
//   PW_DIR=/tmp/pw node scripts/smoke.mjs [截图目录]
// playwright 不进项目依赖:mkdir /tmp/pw && cd /tmp/pw && npm i playwright && npx playwright install chromium
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { join } from "node:path";

const { chromium } = createRequire(join(process.env.PW_DIR ?? process.cwd(), "x.js"))("playwright");
const BASE = process.env.BASE ?? "http://localhost:3111";
const shots = process.argv[2];

const act = (id, name, order, extra = {}) => ({ id, name, order, color: "#55b8ff", icon: { t: "doodle", v: extra.v ?? "walk" }, schedule: { kind: "daily" }, createdAt: "2026-01-01", updatedAt: 1, ...extra });
const SEED = {
  v: 1,
  activities: {
    a: act("a", "散步", 0, { group: "运动" }),
    b: act("b", "读书", 1, { group: "学习", v: "book" }),
    c: act("c", "跳舞", 2, { group: "运动", v: "dance" }),
    d: act("d", "旧习惯", 3, { archived: true, v: "meditate" }),
  },
  logs: {}, expenses: {}, days: {}, checkins: {},
};
const day = new Date(Date.now() - 3 * 864e5).toISOString().slice(0, 10);
SEED.logs[`${day}|d`] = { id: `${day}|d`, date: day, activityId: "d", count: 1, updatedAt: 1 };

const browser = await chromium.launch();
const errors = [];
let step = "";
const ok = (s) => console.log("PASS", s);

async function fresh(viewport = { width: 390, height: 844 }) {
  const ctx = await browser.newContext({ viewport, locale: "zh-CN" });
  await ctx.addInitScript((seed) => {
    if (sessionStorage.getItem("seeded") || localStorage.getItem("colday:prefs:v1")) return;
    sessionStorage.setItem("seeded", "1");
    localStorage.setItem("colday:db:v1", JSON.stringify(seed));
    localStorage.setItem("colday:prefs:v1", JSON.stringify({ welcomed: true }));
  }, SEED);
  const page = await open(ctx);
  return { ctx, page };
}
async function open(ctx) {
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(`${step}: ${e.message}`));
  page.on("console", (m) => m.type() === "error" && !/Failed to load resource|ERR_/.test(m.text()) && errors.push(`${step}: ${m.text()}`));
  await page.goto(BASE);
  await page.getByRole("button", { name: "主页" }).first().waitFor();
  return page;
}
const db = (page) => page.evaluate(() => JSON.parse(localStorage.getItem("colday:db:v1")));
const done = async (page) => Object.values((await db(page)).logs).filter((l) => !l.deleted && l.activityId !== "d").map((l) => l.activityId).sort().join("");
const tile = (page, name) => page.getByRole("button", { name: new RegExp(name) }).filter({ hasText: name }).first();
const shot = (page, name) => shots && page.screenshot({ path: join(shots, `${name}.png`), fullPage: true });
const nav = (page, name) => page.getByRole("button", { name, exact: true }).last().click();

try {
  {
    step = "打卡 + 多开合并";
    const { ctx, page } = await fresh();
    const other = await open(ctx);
    await tile(page, "散步").click();
    await other.waitForTimeout(500);
    await tile(other, "读书").click();
    await page.waitForTimeout(800);
    assert.equal(await done(page), "ab", "两个窗口的打卡都要保留");
    await shot(page, "home");
    ok(step);

    step = "分组筛选 / 设置分节 / 组内排序";
    await page.getByRole("button", { name: "运动", exact: true }).click();
    assert.equal(await page.getByRole("button", { name: "运动", exact: true }).getAttribute("aria-pressed"), "true");
    await nav(page, "设置");
    await page.locator("summary", { hasText: "运动 · 2" }).waitFor();
    await page.getByRole("button", { name: "下移", exact: true }).first().click();
    await page.waitForTimeout(300);
    const a = (await db(page)).activities;
    assert.ok(a.c.order < a.a.order, "组内下移应越过别组活动");
    await shot(page, "settings");
    ok(step);

    step = "编辑器改分组";
    await page.locator("button", { hasText: "读书" }).first().click();
    await page.getByLabel("自定义分组").fill("阅读");
    await shot(page, "editor");
    await page.getByRole("button", { name: /保存/ }).click();
    await page.waitForTimeout(400);
    assert.equal((await db(page)).activities.b.group, "阅读");
    ok(step);

    step = "趋势按组 + 恢复归档";
    await nav(page, "趋势");
    await page.getByRole("button", { name: "阅读", exact: true }).click();
    await shot(page, "trends");
    await page.getByRole("button", { name: "旧习惯", exact: true }).click();
    await page.getByRole("button", { name: "恢复", exact: true }).click();
    await page.waitForTimeout(300);
    assert.equal((await db(page)).activities.d.archived, false);
    ok(step);
    await ctx.close();
  }
  {
    step = "损坏的主库不被覆盖";
    const { ctx, page } = await fresh();
    await page.evaluate(() => localStorage.setItem("colday:db:v1", "{oops"));
    await page.reload();
    await page.getByRole("alert").filter({ hasText: "记录不见了" }).waitFor();
    assert.equal(await page.evaluate(() => localStorage.getItem("colday:corrupt:v1")), "{oops");
    await shot(page, "recover");
    ok(step);

    step = "快照找回";
    await page.getByRole("button", { name: "用本地快照找回" }).click();
    await page.waitForTimeout(500);
    assert.equal(Object.keys((await db(page)).activities).length, 4);
    ok(step);

    step = "主库被清掉后引导找回";
    await page.evaluate(() => localStorage.removeItem("colday:db:v1"));
    await page.reload();
    await page.getByRole("button", { name: "用本地快照找回" }).waitFor();
    ok(step);
    await ctx.close();
  }
  {
    step = "离线可用";
    const { ctx, page } = await fresh({ width: 1280, height: 800 });
    await page.evaluate(() => navigator.serviceWorker.ready.then(() => 0));
    await shot(page, "wide");
    await ctx.setOffline(true);
    await page.reload();
    await tile(page, "散步").click();
    await page.waitForTimeout(400);
    assert.equal(await done(page), "a");
    ok(step);
    await ctx.close();
  }
  {
    step = "日历左右滑动切周/月(M47)";
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: "zh-CN", hasTouch: true, isMobile: true });
    await ctx.addInitScript((seed) => {
      if (localStorage.getItem("colday:prefs:v1")) return;
      localStorage.setItem("colday:db:v1", JSON.stringify(seed));
      localStorage.setItem("colday:prefs:v1", JSON.stringify({ welcomed: true }));
    }, SEED);
    const page = await open(ctx);
    const cdp = await ctx.newCDPSession(page);
    const cal = page.locator("section").filter({ has: page.getByRole("button", { name: "下一页" }) });
    const title = () => cal.locator("div.flex-1.tabular-nums").innerText();
    const pages = cal.locator("[data-page]");
    const dayBtn = () => cal.locator('[data-page="0"] button').nth(3);
    const center = async () => {
      await dayBtn().evaluate((el) => el.scrollIntoView({ block: "center" }));
      await page.waitForTimeout(300);
      const b = await dayBtn().boundingBox();
      return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
    };
    const touch = (type, x, y) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] });
    const swipe = async (dx, dy = 0, { steps = 8, pause = 16, mid, settle = 450 } = {}) => {
      const { x, y } = await center();
      await touch("touchStart", x, y);
      for (let i = 1; i <= steps; i++) {
        await touch("touchMove", x + (dx * i) / steps, y + (dy * i) / steps);
        await page.waitForTimeout(pause);
      }
      await mid?.();
      await touch("touchEnd");
      await page.waitForTimeout(settle);
    };
    const noDialog = async () => assert.equal(await page.getByRole("button", { name: "前一天" }).count(), 0, "滑动不应打开日详情");

    for (const mode of ["周视图", "月视图"]) {
      await cal.getByTitle(mode).or(cal.getByRole("button", { name: mode })).first().click();
      await page.waitForTimeout(400);
      const now = await title();
      await swipe(-170, 0, { mid: async () => assert.equal(await pages.count(), 3, "拖动中应露出相邻页") });
      const next = await title();
      assert.notEqual(next, now, `${mode} 左滑应到下一页`);
      assert.equal(await pages.count(), 1);
      await swipe(170);
      assert.equal(await title(), now, `${mode} 右滑应回来`);
      await swipe(170);
      assert.notEqual(await title(), now);
      assert.notEqual(await title(), next, `${mode} 右滑应到上一页`);
      await swipe(-170);
      assert.equal(await title(), now);
      await swipe(-40, 0, { pause: 80 });
      assert.equal(await title(), now, `${mode} 慢速短拖应回弹`);
      // 连续快滑:上一次归位动画没播完就开始下一次,两页都要算数
      await swipe(-170, 0, { settle: 40 });
      await swipe(-170);
      await swipe(170);
      assert.equal(await title(), next, `${mode} 连续快滑不丢页`);
      await swipe(170);
      await noDialog();
    }

    const top = () => dayBtn().evaluate((el) => el.getBoundingClientRect().top);
    await center();
    const before = [await title(), await top()];
    await swipe(10, 220);
    assert.equal(await title(), before[0], "竖向滑动不翻页");
    assert.ok(Math.abs((await top()) - before[1]) > 40, "从日历上竖滑应能滚动页面");

    // 鼠标拖动(平板接鼠标 / 桌面),拖完不能顺带打开日详情
    const m = await center();
    const t0 = await title();
    await page.mouse.move(m.x, m.y);
    await page.mouse.down();
    await page.mouse.move(m.x - 180, m.y, { steps: 8 });
    await page.mouse.up();
    await page.waitForTimeout(450);
    assert.notEqual(await title(), t0, "鼠标拖动应翻页");
    await noDialog();
    await shot(page, "swipe-month");

    const p = await center();
    await page.touchscreen.tap(p.x, p.y);
    await page.getByRole("button", { name: "前一天" }).waitFor();
    ok(step);
    await ctx.close();
  }
  assert.deepEqual(errors, []);
  console.log("SMOKE PASS");
} catch (e) {
  console.error("FAIL @", step, "\n", e.message, "\n", errors.join("\n"));
  process.exitCode = 1;
} finally {
  await browser.close();
}
