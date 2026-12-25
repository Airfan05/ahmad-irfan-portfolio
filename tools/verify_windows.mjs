/* Launches the packaged Windows app and checks the live WebView through its debug port. */
import { spawn, execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { setTimeout as delay } from "node:timers/promises";
import { resolve } from "node:path";

const exe = resolve("native/release/windows/AhmadIrfanPortfolio.exe");
const port = 9333;
const shot = resolve("shots/windows-app.png");
const child = spawn(exe, [], {
  env: { ...process.env, PORTFOLIO_DEBUG_PORT: String(port) },
  stdio: "ignore",
});
const fail = [];
const check = (name, ok, detail = "") => {
  console.log(`${ok ? "pass" : "FAIL"}  ${name}${ok ? "" : "  " + detail}`);
  if (!ok) fail.push(name);
};

async function target() {
  for (let i = 0; i < 80; i += 1) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
      const page = list.find((t) => t.type === "page" && t.url.includes("portfolio.local"));
      if (page) return page;
    } catch { /* not listening yet */ }
    await delay(250);
  }
  throw new Error("WebView debug target never appeared");
}

function connect(url) {
  const ws = new WebSocket(url);
  let id = 0;
  const pending = new Map();
  ws.addEventListener("message", (event) => {
    const msg = JSON.parse(event.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve: done, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(msg.error.message));
      else done(msg.result);
    }
  });
  const ready = new Promise((done, reject) => {
    ws.addEventListener("open", done, { once: true });
    ws.addEventListener("error", reject, { once: true });
  });
  const send = (method, params = {}) => new Promise((done, reject) => {
    const msgId = ++id;
    pending.set(msgId, { resolve: done, reject });
    ws.send(JSON.stringify({ id: msgId, method, params }));
  });
  return { ws, ready, send };
}

try {
  const t = await target();
  const cdp = connect(t.webSocketDebuggerUrl);
  await cdp.ready;
  await cdp.send("Runtime.enable");
  await cdp.send("Page.enable");
  await delay(1200);
  for (let i = 0; i < 30; i += 1) {
    const ready = await cdp.send("Runtime.evaluate", {
      returnByValue: true,
      expression: `Boolean(window.PORTFOLIO && document.querySelectorAll(".card").length > 0 && document.fonts.status === "loaded")`,
    });
    if (ready.result && ready.result.value === true) break;
    await delay(300);
  }
  const out = await cdp.send("Runtime.evaluate", {
    returnByValue: true,
    awaitPromise: true,
    expression: `(async () => {
      await document.fonts.ready;
      const avatar = document.querySelector(".hero-avatar img");
      const cards = document.querySelectorAll(".card").length;
      const hero = document.querySelector(".hero");
      const r = document.getElementById("hero-avatar").getBoundingClientRect();
      const aim = () => hero.dispatchEvent(new PointerEvent("pointermove", { clientX: r.left + r.width * 0.9, clientY: r.top + r.height * 0.15, pointerType: "mouse", bubbles: true }));
      aim();
      let px = 0;
      for (let i = 0; i < 30; i += 1) {
        await new Promise((res) => setTimeout(res, 100));
        px = Number(hero.style.getPropertyValue("--px"));
        if (px > 0.3) break;
        if (i === 10) aim();
      }
      const reg = await navigator.serviceWorker.getRegistration().catch(() => null);
      return {
        href: location.href,
        title: document.title,
        cards,
        expected: window.PORTFOLIO.projects.length,
        avatar: avatar.complete && avatar.naturalWidth > 0,
        px,
        sw: Boolean(reg),
        w: innerWidth, h: innerHeight
      };
    })()`,
  });
  const r = out.result.value;
  console.log(JSON.stringify(r));
  check("page loads in the Windows app", r.href.startsWith("https://portfolio.local/index.html"), r.href);
  check("title is set", r.title.includes("Ahmad Irfan"), r.title);
  check("all cards render", r.cards === r.expected, `${r.cards}/${r.expected}`);
  check("avatar image decoded", r.avatar === true);
  check("avatar follows cursor in app", r.px > 0.3, String(r.px));
  const png = await cdp.send("Page.captureScreenshot", { format: "png" });
  writeFileSync(shot, Buffer.from(png.data, "base64"));
  console.log("screenshot", shot);
  cdp.ws.close();
} catch (error) {
  check("harness", false, error.message);
} finally {
  try { execFileSync("taskkill", ["/PID", String(child.pid), "/T", "/F"], { stdio: "ignore" }); } catch { /* already gone */ }
}
if (fail.length) process.exitCode = 1;
