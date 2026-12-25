/* Verifies the installed Android WebView app through the WebView DevTools socket. */
import { execFileSync } from "node:child_process";
import { existsSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const outFile = resolve(root, "shots/android-verify.json");
const shotFile = resolve(root, "shots/android-verify.png");
const sdkAdb = process.env.ANDROID_HOME ? resolve(process.env.ANDROID_HOME, "platform-tools", "adb.exe") : "";
const adb = sdkAdb && existsSync(sdkAdb) ? sdkAdb : "adb";
const device = process.env.ANDROID_SERIAL || "emulator-5554";
const appId = "my.ahmadirfan.portfolio";
const port = 9334;

const checks = {};
const check = (name, pass, detail = "") => {
  checks[name] = { pass: Boolean(pass), detail: String(detail) };
  console.log(`${pass ? "pass" : "FAIL"}  ${name}${pass ? "" : "  " + detail}`);
};
const adbRun = (...args) =>
  execFileSync(adb, ["-s", device, ...args], { encoding: "utf8", timeout: 20000 }).trim();

function connect(url) {
  const ws = new WebSocket(url);
  let id = 0;
  const pending = new Map();
  const handlers = new Map();
  ws.addEventListener("message", (event) => {
    const msg = JSON.parse(event.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve: done, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(msg.error.message));
      else done(msg.result);
      return;
    }
    if (msg.method && handlers.has(msg.method)) {
      for (const fn of handlers.get(msg.method)) fn(msg.params);
    }
  });
  const ready = new Promise((done, reject) => {
    ws.addEventListener("open", done, { once: true });
    ws.addEventListener("error", reject, { once: true });
  });
  ws.addEventListener("close", () => {
    for (const { reject } of pending.values()) reject(new Error("CDP socket closed"));
    pending.clear();
  });
  const send = (method, params = {}) =>
    new Promise((done, reject) => {
      const msgId = ++id;
      pending.set(msgId, { resolve: done, reject });
      ws.send(JSON.stringify({ id: msgId, method, params }));
    });
  const on = (method, fn) => {
    if (!handlers.has(method)) handlers.set(method, []);
    handlers.get(method).push(fn);
    return () => {
      const list = handlers.get(method) || [];
      const i = list.indexOf(fn);
      if (i >= 0) list.splice(i, 1);
    };
  };
  return { ws, ready, send, on };
}

function touchPoint(x, y, id = 1) {
  return { x, y, id, radiusX: 4, radiusY: 4, force: 1 };
}

async function evalValue(cdp, expression) {
  const res = await cdp.send("Runtime.evaluate", {
    expression,
    returnByValue: true,
    awaitPromise: true,
  });
  if (res.exceptionDetails) {
    throw new Error(res.exceptionDetails.exception?.description || res.exceptionDetails.text || "evaluate failed");
  }
  return res.result.value;
}

const report = {
  generatedAt: new Date().toISOString(),
  device,
  appId,
  target: null,
  checks,
  console: { errors: [], exceptions: [], logErrors: [], warnings: 0 },
  measurements: {},
  screenshot: null,
};

let cdp;
try {
  const pid = adbRun("shell", "pidof", appId).split(/\s+/)[0];
  if (!pid) throw new Error(`app ${appId} is not running`);
  const unixTable = adbRun("shell", "cat", "/proc/net/unix");
  const socketName = `webview_devtools_remote_${pid}`;
  if (!unixTable.includes(socketName)) {
    throw new Error(`socket ${socketName} not found in /proc/net/unix`);
  }
  adbRun("forward", `tcp:${port}`, `localabstract:${socketName}`);

  let target = null;
  for (let i = 0; i < 20; i += 1) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
      target = list.find((t) => t.type === "page" && t.url.includes("android_asset/www/index.html")) ||
        list.find((t) => t.type === "page");
      if (target) break;
    } catch {
      /* socket may still be starting */
    }
    await delay(250);
  }
  if (!target) throw new Error("WebView debug target never appeared");
  report.target = {
    id: target.id,
    title: target.title,
    url: target.url,
    socketPid: Number(pid),
    socketName,
    webSocketDebuggerUrl: target.webSocketDebuggerUrl,
  };

  cdp = connect(target.webSocketDebuggerUrl);
  await cdp.ready;

  // Collect load and interaction errors from a fresh page load.
  const collectErrors = () => {
    report.console.errors = [];
    report.console.exceptions = [];
    report.console.logErrors = [];
    report.console.warnings = 0;
  };
  cdp.on("Runtime.consoleAPICalled", (p) => {
    if (p.type === "error") {
      report.console.errors.push(p.args.map((a) => a.value ?? a.description ?? a.type).join(" "));
    } else if (p.type === "warning") {
      report.console.warnings += 1;
    }
  });
  cdp.on("Runtime.exceptionThrown", (p) => {
    const d = p.exceptionDetails;
    report.console.exceptions.push(d.exception?.description || d.text || "exception");
  });
  cdp.on("Log.entryAdded", (p) => {
    const e = p.entry;
    if (e.level === "error") report.console.logErrors.push(`${e.source}: ${e.text}`);
    else if (e.level === "warning") report.console.warnings += 1;
  });

  await cdp.send("Runtime.enable");
  await cdp.send("Page.enable");
  await cdp.send("Log.enable");
  await delay(150);
  collectErrors();

  await delay(1200);

  const basics = await evalValue(cdp, `(async () => {
    await document.fonts.ready;
    window.scrollTo(0, 0);
    const avatar = document.querySelector("#hero-avatar");
    const img = document.querySelector("#hero-avatar img");
    const hero = document.querySelector(".hero");
    const r = avatar ? avatar.getBoundingClientRect() : null;
    return {
      href: location.href,
      title: document.title,
      readyState: document.readyState,
      cards: document.querySelectorAll(".card").length,
      expected: window.PORTFOLIO && window.PORTFOLIO.projects ? window.PORTFOLIO.projects.length : null,
      avatarExists: Boolean(avatar),
      avatarImg: Boolean(img && img.complete && img.naturalWidth > 0),
      avatarNatural: img ? [img.naturalWidth, img.naturalHeight] : null,
      avatarRect: r ? { x: r.x, y: r.y, width: r.width, height: r.height } : null,
      viewport: { width: innerWidth, height: innerHeight, dpr: devicePixelRatio },
      reduceMotion: matchMedia("(prefers-reduced-motion: reduce)").matches,
      initialPx: Number(hero ? (hero.style.getPropertyValue("--px") || 0) : 0),
      initialMood: (document.querySelector("#mood-text") || {}).textContent || "",
      profile: navigator.userAgent
    };
  })()`);
  report.measurements.basics = { ...basics };

  check("page loaded in Android WebView", basics.href.includes("file:///android_asset/www/index.html"), basics.href);
  check("title is set", basics.title.includes("Ahmad Irfan"), basics.title);
  check("all 30 cards exist", basics.cards === 30 && basics.expected === 30, `dom=${basics.cards} data=${basics.expected}`);
  check("avatar image decoded", basics.avatarImg === true, JSON.stringify(basics.avatarNatural));
  check("reduced motion is off for interaction checks", basics.reduceMotion === false, String(basics.reduceMotion));

  // Bring the avatar comfortably into the viewport, then measure its CSS box.
  const box = await evalValue(cdp, `(async () => {
    const avatar = document.querySelector("#hero-avatar");
    const hero = document.querySelector(".hero");
    avatar.scrollIntoView({ block: "center", inline: "center" });
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    await new Promise((r) => setTimeout(r, 120));
    const r = avatar.getBoundingClientRect();
    const hr = hero.getBoundingClientRect();
    return {
      avatar: { left: r.left, top: r.top, width: r.width, height: r.height },
      hero: { left: hr.left, top: hr.top, width: hr.width, height: hr.height },
      px: Number(hero.style.getPropertyValue("--px") || 0),
      py: Number(hero.style.getPropertyValue("--py") || 0),
      viewport: { width: innerWidth, height: innerHeight }
    };
  })()`);
  report.measurements.touchBox = box;

  const start = {
    x: box.avatar.left + box.avatar.width * 0.16,
    y: box.avatar.top + box.avatar.height * 0.32,
  };
  const mid = {
    x: box.avatar.left + box.avatar.width * 0.52,
    y: box.avatar.top + box.avatar.height * 0.46,
  };
  const end = {
    x: box.avatar.left + box.avatar.width * 0.86,
    y: box.avatar.top + box.avatar.height * 0.58,
  };
  const beforePx = box.px;
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [touchPoint(start.x, start.y)],
    modifiers: 0,
  });
  await delay(60);
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchMove",
    touchPoints: [touchPoint(mid.x, mid.y)],
    modifiers: 0,
  });
  await delay(60);
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchMove",
    touchPoints: [touchPoint(end.x, end.y)],
    modifiers: 0,
  });
  await delay(850);
  const during = await evalValue(cdp, `(() => {
    const hero = document.querySelector(".hero");
    return {
      px: Number(hero.style.getPropertyValue("--px") || 0),
      py: Number(hero.style.getPropertyValue("--py") || 0),
      spotLive: Boolean(document.querySelector("#hero-spot.is-live"))
    };
  })()`);
  report.measurements.touchMove = { start, mid, end, beforePx, during };
  check(
    "touch drag changes avatar --px",
    Math.abs(during.px - beforePx) > 0.15 && during.px > 0,
    `before=${beforePx.toFixed(3)} during=${during.px.toFixed(3)}`
  );

  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [], modifiers: 0 });
  let settledPx = during.px;
  let settleMs = 0;
  const settleStart = Date.now();
  for (let i = 0; i < 40; i += 1) {
    await delay(100);
    settledPx = await evalValue(cdp, `Number(document.querySelector(".hero").style.getPropertyValue("--px") || 0)`);
    if (Math.abs(settledPx) < 0.02) {
      settleMs = Date.now() - settleStart;
      break;
    }
  }
  const afterEnd = await evalValue(cdp, `(() => {
    const hero = document.querySelector(".hero");
    return {
      px: Number(hero.style.getPropertyValue("--px") || 0),
      py: Number(hero.style.getPropertyValue("--py") || 0),
      spotLive: Boolean(document.querySelector("#hero-spot.is-live"))
    };
  })()`);
  report.measurements.touchEnd = { ...afterEnd, settleMs };
  check(
    "touch end lets avatar settle",
    Math.abs(afterEnd.px) < 0.03 && Math.abs(afterEnd.px) < Math.abs(during.px) - 0.1,
    `during=${during.px.toFixed(3)} after=${afterEnd.px.toFixed(3)} settledInMs=${settleMs}`
  );

  // Watch class and mood transitions around a real touch tap.
  const beforeTap = await evalValue(cdp, `(() => {
    const avatar = document.querySelector("#hero-avatar");
    const ring = document.querySelector(".avatar-ring");
    const mood = document.querySelector("#mood-text");
    window.__androidVerify = { avatarClasses: [], ringClasses: [], moods: [], clicks: [], t0: performance.now() };
    const rec = (kind, node, value) => {
      const list = window.__androidVerify[kind];
      if (list[list.length - 1] !== value) list.push(value);
      return node;
    };
    rec("moods", mood, mood.textContent);
    new MutationObserver(() => rec("moods", mood, mood.textContent)).observe(mood, {
      childList: true, characterData: true, subtree: true
    });
    new MutationObserver(() => rec("avatarClasses", avatar, avatar.className)).observe(avatar, {
      attributes: true, attributeFilter: ["class"]
    });
    new MutationObserver(() => rec("ringClasses", ring, ring.className)).observe(ring, {
      attributes: true, attributeFilter: ["class"]
    });
    avatar.addEventListener("click", (event) => {
      window.__androidVerify.clicks.push({
        trusted: event.isTrusted,
        x: event.clientX,
        y: event.clientY,
        at: Math.round(performance.now() - window.__androidVerify.t0)
      });
    }, true);
    const r = avatar.getBoundingClientRect();
    return {
      mood: mood.textContent,
      avatarClass: avatar.className,
      ringClass: ring.className,
      cx: r.left + r.width * 0.5,
      cy: r.top + r.height * 0.45
    };
  })()`);

  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [touchPoint(beforeTap.cx, beforeTap.cy)],
    modifiers: 0,
  });
  await delay(70);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [], modifiers: 0 });
  await delay(220);
  const afterTap = await evalValue(cdp, `(() => {
    const a = window.__androidVerify;
    const avatar = document.querySelector("#hero-avatar");
    const ring = document.querySelector(".avatar-ring");
    return {
      ...a,
      nowMood: document.querySelector("#mood-text").textContent,
      nowAvatar: avatar.className,
      nowRing: ring.className
    };
  })()`);
  report.measurements.tap = { before: beforeTap, after: afterTap };
  const boopLines = [
    "Hi. You clicked.",
    "That tickled the polygons.",
    "Careful, I am only pixels.",
    "Noted. Say hi below.",
  ];
  const clickHappened = afterTap.clicks.length > 0 && afterTap.clicks.every((c) => c.trusted);
  const avatarBooped = afterTap.avatarClasses.some((c) => c.split(/\s+/).includes("is-booped"));
  const ringPinged = afterTap.ringClasses.some((c) => c.split(/\s+/).includes("is-ping"));
  const moodChanged = afterTap.moods.length > 1 && afterTap.moods[afterTap.moods.length - 1] !== beforeTap.mood;
  const boopText = boopLines.includes(afterTap.nowMood) || afterTap.moods.some((m, i) => i > 0 && boopLines.includes(m));

  check("touch tap synthesizes trusted click on avatar", clickHappened, JSON.stringify(afterTap.clicks));
  check("tap changes avatar mood text", moodChanged && boopText, `before="${beforeTap.mood}" after="${afterTap.nowMood}"`);
  check("boop class fires on avatar", avatarBooped, JSON.stringify(afterTap.avatarClasses));
  check("ring ping class fires", ringPinged, JSON.stringify(afterTap.ringClasses));

  await delay(500);
  const consoleSummary = {
    errors: [...report.console.errors],
    exceptions: [...report.console.exceptions],
    logErrors: [...report.console.logErrors],
    warnings: report.console.warnings,
  };
  check(
    "no console errors or exceptions",
    consoleSummary.errors.length === 0 && consoleSummary.exceptions.length === 0 && consoleSummary.logErrors.length === 0,
    JSON.stringify(consoleSummary)
  );

  try {
    const png = await cdp.send("Page.captureScreenshot", { format: "png" });
    writeFileSync(shotFile, Buffer.from(png.data, "base64"));
    report.screenshot = shotFile;
    check("screenshot captured", true, shotFile);
  } catch (error) {
    check("screenshot captured", false, error.message);
  }
} catch (error) {
  check("harness", false, error.stack || error.message);
} finally {
  report.passed = Object.values(checks).filter((c) => c.pass).length;
  report.failed = Object.values(checks).filter((c) => !c.pass).length;
  report.total = Object.keys(checks).length;
  writeFileSync(outFile, JSON.stringify(report, null, 2) + "\n");
  console.log(`\n${report.passed}/${report.total} checks passed; wrote ${outFile}`);
  try { cdp?.ws.close(); } catch { /* already closed */ }
}
if (report.failed) process.exitCode = 1;
