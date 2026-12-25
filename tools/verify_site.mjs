/**
 * Headless Chrome gate for the portfolio page.
 * Run: node tools/verify_site.mjs --width 1440 --height 1000 [--shot shots/desktop.png] [--full]
 */
import { spawn } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { setTimeout as delay } from "node:timers/promises";

const args = process.argv.slice(2);
const arg = (name, fallback = null) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const width = Number(arg("--width", 1440));
const height = Number(arg("--height", 1000));
const shotPath = arg("--shot");
const full = args.includes("--full");
const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const PAGE = arg("--url") || ("file:///" + resolve("index.html").replace(/\\/g, "/"));

const profile = mkdtempSync(join(tmpdir(), "pf-"));
const chrome = spawn(CHROME, [
  "--headless=new",
  "--disable-gpu",
  "--hide-scrollbars",
  "--no-first-run",
  "--no-default-browser-check",
  "--remote-debugging-port=0",
  "--user-data-dir=" + profile,
  `--window-size=${width},${height}`,
  "about:blank",
], { stdio: "ignore" });

const fail = [];
const report = { viewport: `${width}x${height}` };
const check = (name, ok, detail) => {
  report[name] = ok ? "pass" : "FAIL";
  if (!ok) fail.push(`${name}${detail ? `: ${detail}` : ""}`);
};

async function port() {
  const file = join(profile, "DevToolsActivePort");
  for (let i = 0; i < 120; i += 1) {
    if (existsSync(file)) {
      const line = readFileSync(file, "utf8").split("\n")[0].trim();
      if (line) return Number(line);
    }
    await delay(100);
  }
  throw new Error("Chrome never wrote DevToolsActivePort");
}

function connect(url) {
  const ws = new WebSocket(url);
  let id = 0;
  const pending = new Map();
  const events = [];
  ws.addEventListener("message", (event) => {
    const msg = JSON.parse(event.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve: done, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(msg.error.message));
      else done(msg.result);
    } else if (msg.method) events.push(msg);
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
  return { ws, ready, send, events };
}

async function evaluate(cdp, expression) {
  const out = await cdp.send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
  if (out.exceptionDetails) throw new Error(out.exceptionDetails.exception?.description || "evaluate failed");
  return out.result.value;
}

try {
  const p = await port();
  const target = await (await fetch(`http://127.0.0.1:${p}/json/new?${encodeURIComponent(PAGE)}`, { method: "PUT" })).json();
  const cdp = connect(target.webSocketDebuggerUrl);
  await cdp.ready;
  await cdp.send("Runtime.enable");
  await cdp.send("Page.enable");
  await cdp.send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: width < 600 });
  await cdp.send("Page.navigate", { url: PAGE });
  await delay(1400);
  await evaluate(cdp, `document.documentElement.style.scrollBehavior = "auto"; true`);

  const consoleErrors = cdp.events
    .filter((e) => e.method === "Runtime.consoleAPICalled" && e.params.type === "error")
    .map((e) => e.params.args.map((a) => a.value ?? a.description).join(" "));
  const exceptions = cdp.events
    .filter((e) => e.method === "Runtime.exceptionThrown")
    .map((e) => e.params.exceptionDetails.text);
  check("no console errors", consoleErrors.length === 0, consoleErrors.join(" | "));
  check("no page exceptions", exceptions.length === 0, exceptions.join(" | "));

  const layout = await evaluate(cdp, `(() => {
    const doc = document.documentElement;
    const wide = [...document.querySelectorAll("body *")]
      .filter((el) => el.getBoundingClientRect().right > doc.clientWidth + 1)
      .slice(0, 6)
      .map((el) => el.tagName.toLowerCase() + "." + (el.className || el.id || "") + " right=" + Math.round(el.getBoundingClientRect().right));
    const tiny = [...document.querySelectorAll("a[href], button, input")]
      .filter((el) => el.offsetParent !== null && !el.closest(".skip"))
      .map((el) => ({ el: (el.className || el.id || el.tagName), h: Math.round(el.getBoundingClientRect().height), w: Math.round(el.getBoundingClientRect().width) }))
      .filter((x) => x.h < 44 || x.w < 44);
    return {
      client: doc.clientWidth,
      scroll: doc.scrollWidth,
      offenders: wide,
      cards: document.querySelectorAll(".card").length,
      expected: window.PORTFOLIO.projects.length,
      chips: document.querySelectorAll(".chip").length,
      expectedChips: window.PORTFOLIO.categories.length + 1,
      count: document.getElementById("result-count").textContent,
      tiny,
      h1: document.querySelectorAll("h1").length,
      imgsNoAlt: [...document.querySelectorAll("img")].filter((i) => !i.hasAttribute("alt")).length,
      buttonsNoName: [...document.querySelectorAll("button")].filter((b) => !(b.textContent.trim() || b.getAttribute("aria-label"))).length,
      emDash: document.body.innerText.includes("\\u2014"),
      overflowX: getComputedStyle(document.body).overflowX
    };
  })()`);
  report.layout = layout;
  check("no horizontal overflow", layout.scroll <= layout.client + 1, `${layout.scroll} vs ${layout.client} ${JSON.stringify(layout.offenders)}`);
  check("all cards render", layout.cards === layout.expected, `${layout.cards} of ${layout.expected}`);
  check("all chips render", layout.chips === layout.expectedChips, `${layout.chips} of ${layout.expectedChips}`);
  check("count reads naturally", /^\d+ projects?$/.test(layout.count), layout.count);
  check("tap targets >= 44px", layout.tiny.length === 0, JSON.stringify(layout.tiny));
  check("single h1", layout.h1 === 1, String(layout.h1));
  check("images have alt", layout.imgsNoAlt === 0, String(layout.imgsNoAlt));
  check("buttons have names", layout.buttonsNoName === 0, String(layout.buttonsNoName));
  check("no em dash in copy", layout.emDash === false, "em dash found");

  const assets = await evaluate(cdp, `(async () => {
    await document.fonts.ready;
    const avatar = document.querySelector(".hero-avatar img");
    const portrait = document.querySelector(".portrait img");
    portrait.scrollIntoView({ block: "center" });
    for (let i = 0; i < 50 && !(portrait.complete && portrait.naturalWidth > 0); i += 1) {
      await new Promise((r) => setTimeout(r, 100));
    }
    try { await portrait.decode(); } catch { /* broken image */ }
    window.scrollTo(0, 0);
    return {
      bricolage: document.fonts.check('700 24px "Bricolage"'),
      serif: document.fonts.check('italic 24px "Instrument Serif"'),
      avatar: avatar.complete && avatar.naturalWidth > 0,
      avatarSize: avatar.naturalWidth + "x" + avatar.naturalHeight,
      portrait: portrait.complete && portrait.naturalWidth > 0
    };
  })()`);
  report.assets = assets;
  check("display font loads", assets.bricolage === true, JSON.stringify(assets));
  check("serif accent font loads", assets.serif === true, JSON.stringify(assets));
  check("avatar decoded", assets.avatar === true, assets.avatarSize);
  check("portrait decoded", assets.portrait === true, String(assets.portrait));

  const contrast = await evaluate(cdp, `(() => {
    const parse = (c) => c.match(/[\\d.]+/g).slice(0, 3).map(Number);
    const lum = (rgb) => {
      const [r, g, b] = rgb.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const ratio = (a, b) => { const l1 = lum(parse(a)), l2 = lum(parse(b)); const hi = Math.max(l1, l2), lo = Math.min(l1, l2); return +((hi + 0.05) / (lo + 0.05)).toFixed(2); };
    const bg = getComputedStyle(document.body).backgroundColor;
    const pairs = {
      body: [getComputedStyle(document.querySelector(".about-copy p")).color, bg],
      muted: [getComputedStyle(document.querySelector(".hero-caption")).color, bg],
      button: [getComputedStyle(document.querySelector(".btn-solid")).color, getComputedStyle(document.querySelector(".btn-solid")).backgroundColor],
      chipActive: [getComputedStyle(document.querySelector('.chip[aria-pressed="true"]')).color, getComputedStyle(document.querySelector('.chip[aria-pressed="true"]')).backgroundColor]
    };
    return Object.fromEntries(Object.entries(pairs).map(([k, [fg, b]]) => [k, ratio(fg, b)]));
  })()`);
  report.contrast = contrast;
  check("body copy contrast >= 4.5", contrast.body >= 4.5, String(contrast.body));
  check("muted copy contrast >= 4.5", contrast.muted >= 4.5, String(contrast.muted));
  check("button contrast >= 4.5", contrast.button >= 4.5, String(contrast.button));
  check("active chip contrast >= 4.5", contrast.chipActive >= 4.5, String(contrast.chipActive));

  const filter = await evaluate(cdp, `(() => {
    const total = window.PORTFOLIO.projects.length;
    const seen = [...document.querySelectorAll(".chip")].map((chip) => {
      chip.click();
      return {
        label: chip.firstChild.textContent.trim(),
        cards: document.querySelectorAll(".card").length,
        badge: Number(chip.querySelector(".chip-count").textContent)
      };
    });
    document.querySelector('.chip[data-cat="all"]').click();
    const input = document.getElementById("search");
    input.value = "telegram";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    const search = { cards: document.querySelectorAll(".card").length, count: document.getElementById("result-count").textContent };
    input.value = "zzzznotathing";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    const none = { cards: document.querySelectorAll(".card").length, empty: !document.getElementById("empty").hidden };
    input.value = "";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    return { seen, search, none, restored: document.querySelectorAll(".card").length, total };
  })()`);
  report.filter = filter;
  check("every chip filters to its badge", filter.seen.every((c) => c.cards === c.badge), JSON.stringify(filter.seen.filter((c) => c.cards !== c.badge)));
  check("search narrows results", filter.search.cards > 0 && filter.search.cards < filter.total, JSON.stringify(filter.search));
  check("empty state shows", filter.none.cards === 0 && filter.none.empty === true, JSON.stringify(filter.none));
  check("filters restore all", filter.restored === filter.total, `${filter.restored} of ${filter.total}`);

  const dialog = await evaluate(cdp, `(() => {
    const btn = document.querySelector(".card-open");
    const label = btn.getAttribute("aria-label");
    btn.click();
    const el = document.getElementById("project-dialog");
    return {
      open: el.open,
      modal: el.matches(":modal"),
      title: document.getElementById("dialog-title").textContent,
      label,
      focus: document.activeElement.id,
      highlights: document.querySelectorAll("#dialog-list li").length,
      stack: document.querySelectorAll("#dialog-stack li").length
    };
  })()`);
  report.dialog = dialog;
  check("dialog opens as modal", dialog.open === true && dialog.modal === true && Boolean(dialog.title), JSON.stringify(dialog));
  check("dialog focuses close", dialog.focus === "dialog-close", dialog.focus);
  check("dialog fills content", dialog.highlights > 0 && dialog.stack > 0, JSON.stringify(dialog));

  await delay(80);
  const closed = await evaluate(cdp, `(() => {
    document.getElementById("dialog-close").click();
    return { open: document.getElementById("project-dialog").open, focus: document.activeElement.className };
  })()`);
  await delay(220);
  const returned = await evaluate(cdp, `document.activeElement.className`);
  report.dialogClose = { ...closed, returned };
  check("dialog closes", closed.open === false, JSON.stringify(closed));
  check("focus returns to the card", String(returned).includes("card-open"), returned);

  const theme = await evaluate(cdp, `(() => {
    const before = document.documentElement.dataset.theme;
    document.getElementById("theme-toggle").click();
    const after = document.documentElement.dataset.theme;
    const stored = localStorage.getItem("irfan-theme");
    const pressed = document.getElementById("theme-toggle").getAttribute("aria-pressed");
    return { before, after, stored, pressed };
  })()`);
  report.theme = theme;
  check("theme toggles", theme.before !== theme.after, JSON.stringify(theme));
  check("theme persists", theme.stored === theme.after, theme.stored);
  check("toggle reports state", theme.pressed === "true", theme.pressed);

  const lightContrast = await evaluate(cdp, `(() => {
    const parse = (c) => c.match(/[\\d.]+/g).slice(0, 3).map(Number);
    const lum = (rgb) => {
      const [r, g, b] = rgb.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const ratio = (a, b) => { const l1 = lum(parse(a)), l2 = lum(parse(b)); const hi = Math.max(l1, l2), lo = Math.min(l1, l2); return +((hi + 0.05) / (lo + 0.05)).toFixed(2); };
    document.getElementById("theme-toggle").click();
    const bg = getComputedStyle(document.body).backgroundColor;
    return {
      muted: ratio(getComputedStyle(document.querySelector(".hero-caption")).color, bg),
      accentText: ratio(getComputedStyle(document.querySelector(".display em")).color, bg),
      body: ratio(getComputedStyle(document.querySelector(".about-copy p")).color, bg)
    };
  })()`);
  report.lightContrast = lightContrast;
  check("light muted contrast >= 4.5", lightContrast.muted >= 4.5, String(lightContrast.muted));
  check("light accent contrast >= 4.5", lightContrast.accentText >= 4.5, String(lightContrast.accentText));

  const nav = await evaluate(cdp, `(() => {
    const links = [...document.querySelectorAll(".site-nav a, .brand")].map((a) => ({ href: a.getAttribute("href"), ok: Boolean(document.querySelector(a.getAttribute("href"))) }));
    const skip = document.querySelector(".skip").getAttribute("href");
    return { links, skipOk: Boolean(document.querySelector(skip)), resume: document.getElementById("resume-link").getAttribute("href") };
  })()`);
  report.nav = nav;
  check("nav targets exist", nav.links.every((l) => l.ok), JSON.stringify(nav.links));
  check("skip link target exists", nav.skipOk === true, "missing");
  check("resume link set", nav.resume.endsWith("resume.pdf"), nav.resume);

  const reveal = await evaluate(cdp, `(async () => {
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const step = Math.round(window.innerHeight * 0.6);
    for (let y = 0; y <= document.body.scrollHeight; y += step) {
      window.scrollTo(0, y);
      await wait(140);
    }
    await wait(1000);
    const rest = [...document.querySelectorAll(".js-reveal")].filter((el) => !el.classList.contains("is-in"));
    const sample = rest.slice(0, 4).map((el) => el.className + " top=" + Math.round(el.getBoundingClientRect().top));
    window.scrollTo(0, 0);
    await wait(150);
    return { hidden: rest.length, sample, scrolled: Math.round(document.body.scrollHeight) };
  })()`);
  report.reveal = reveal;
  check("scroll reveals land", reveal.hidden === 0, `${reveal.hidden} still hidden`);

  const tilt = await evaluate(cdp, `(async () => {
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const card = document.querySelector(".card-open");
    card.scrollIntoView({ block: "center" });
    await wait(900);
    const r = card.getBoundingClientRect();
    const x = r.left + r.width * 0.85;
    const y = r.top + r.height * 0.15;
    const plate = card.querySelector(".plate");
    plate.dispatchEvent(new PointerEvent("pointermove", { clientX: x, clientY: y, pointerType: "mouse", bubbles: true }));
    await wait(250);
    const on = {
      rx: parseFloat(card.style.getPropertyValue("--rx")),
      ry: parseFloat(card.style.getPropertyValue("--ry")),
      mx: card.style.getPropertyValue("--mx"),
      plateMx: plate.style.getPropertyValue("--mx"),
      transform: getComputedStyle(card).transform,
    };
    plate.dispatchEvent(new PointerEvent("pointerout", { clientX: x, clientY: y, pointerType: "mouse", bubbles: true, relatedTarget: document.body }));
    await wait(700);
    const off = { rx: card.style.getPropertyValue("--rx"), ry: card.style.getPropertyValue("--ry"), transform: getComputedStyle(card).transform };
    window.scrollTo(0, 0);
    await wait(250);
    return { on, off };
  })()`);
  report.tilt = tilt;
  check("cards tilt toward the cursor", Math.abs(tilt.on.rx) > 1 && Math.abs(tilt.on.ry) > 1 && tilt.on.transform.startsWith("matrix3d") && tilt.on.mx !== "" && tilt.on.plateMx !== "", JSON.stringify(tilt.on));
  check("card tilt resets on leave", tilt.off.rx === "" && tilt.off.ry === "" && (tilt.off.transform === "none" || /^matrix(3d)?\(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1,/.test(tilt.off.transform)), JSON.stringify(tilt.off));

  const reactive = await evaluate(cdp, `(async () => {
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    window.scrollTo(0, 0);
    await wait(150);
    const hero = document.querySelector(".hero");
    const avatar = document.getElementById("hero-avatar");
    const spot = document.getElementById("hero-spot");
    const mood = document.getElementById("mood-text");
    const ring = document.querySelector(".avatar-ring");
    const r = avatar.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    const before = { px: Number(hero.style.getPropertyValue("--px") || 0), mood: mood.textContent };
    hero.dispatchEvent(new PointerEvent("pointermove", { clientX: cx + r.width * 0.42, clientY: cy - r.height * 0.34, pointerType: "mouse", bubbles: true }));
    await wait(550);
    const moved = {
      px: Number(hero.style.getPropertyValue("--px")),
      py: Number(hero.style.getPropertyValue("--py")),
      spot: spot.classList.contains("is-live"),
      stage: getComputedStyle(document.querySelector(".avatar-stage")).transform,
      light: getComputedStyle(document.querySelector(".avatar-light")).backgroundImage.includes("radial-gradient"),
    };
    avatar.dispatchEvent(new MouseEvent("click", { clientX: cx, clientY: cy, bubbles: true }));
    await wait(120);
    const afterClick = { mood: mood.textContent, booped: avatar.classList.contains("is-booped"), ring: ring.classList.contains("is-ping") };
    hero.dispatchEvent(new PointerEvent("pointerleave", { pointerType: "mouse", bubbles: true }));
    let restPx = Number(hero.style.getPropertyValue("--px"));
    const restDeadline = performance.now() + 2000;
    while (performance.now() < restDeadline && Math.abs(restPx) >= 0.05) { await wait(60); restPx = Number(hero.style.getPropertyValue("--px")); }
    const rest = { px: restPx };
    const mkTouch = (type, x, y) => {
      const ev = new Event(type, { bubbles: true });
      Object.defineProperty(ev, "touches", { value: type === "touchend" ? [] : [{ clientX: x, clientY: y }] });
      return ev;
    };
    hero.dispatchEvent(mkTouch("touchstart", cx - r.width * 0.4, cy + r.height * 0.3));
    await wait(500);
    const touchPx = Number(hero.style.getPropertyValue("--px"));
    const touchPy = Number(hero.style.getPropertyValue("--py"));
    hero.dispatchEvent(mkTouch("touchend"));
    let touchRest = Number(hero.style.getPropertyValue("--px"));
    const touchDeadline = performance.now() + 2200;
    while (performance.now() < touchDeadline && Math.abs(touchRest) >= 0.05) { await wait(60); touchRest = Number(hero.style.getPropertyValue("--px")); }
    window.scrollTo(0, document.documentElement.scrollHeight);
    await wait(350);
    const progress = Number(getComputedStyle(document.getElementById("progress")).getPropertyValue("--progress"));
    window.scrollTo(0, 0);
    await wait(150);
    const install = document.getElementById("install-btn");
    const installHiddenBefore = install.hidden;
    window.dispatchEvent(new Event("beforeinstallprompt", { cancelable: true }));
    const installShown = !install.hidden;
    install.hidden = true;
    return { before, moved, afterClick, rest, touchPx, touchPy, touchRest, progress, dust: document.querySelectorAll(".dust").length, installHiddenBefore, installShown };
  })()`);
  report.reactive = reactive;
  check("avatar follows cursor", reactive.moved.px > 0.3 && reactive.moved.py < -0.2 && reactive.moved.stage !== "none", JSON.stringify(reactive.moved));
  check("pointer light and spot track", reactive.moved.spot === true && reactive.moved.light === true, JSON.stringify(reactive.moved));
  check("avatar click reacts", reactive.afterClick.booped === true && reactive.afterClick.ring === true && reactive.afterClick.mood !== reactive.before.mood, JSON.stringify(reactive.afterClick));
  check("avatar settles after pointer leaves", Math.abs(reactive.rest.px) < 0.05, String(reactive.rest.px));
  check("avatar follows touch", reactive.touchPx < -0.3 && reactive.touchPy > 0.2, `${reactive.touchPx}, ${reactive.touchPy}`);
  check("avatar settles after touch", Math.abs(reactive.touchRest) < 0.05, String(reactive.touchRest));
  check("ambient dust rendered", reactive.dust >= 10, String(reactive.dust));
  check("scroll progress advances", reactive.progress > 0.8, String(reactive.progress));
  check("install button is offered", reactive.installShown === true, JSON.stringify([reactive.installHiddenBefore, reactive.installShown]));

  const face = await evaluate(cdp, `(async () => {
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    window.scrollTo(0, 0);
    await wait(200);
    const hero = document.querySelector(".hero");
    const avatar = document.getElementById("hero-avatar");
    const faces = () => [...avatar.querySelectorAll(".avatar-face")];
    const gazeEls = () => [...avatar.querySelectorAll(".avatar-face[data-gaze]")];
    const on = () => [...avatar.querySelectorAll(".avatar-face.is-on")].map((i) => i.dataset.face);
    const opacities = () => Object.fromEntries(gazeEls().map((i) => [i.dataset.face, Number(getComputedStyle(i).opacity)]));
    const gazeSum = (o) => Object.values(o).reduce((a, b) => a + b, 0);
    const maxGaze = (o) => Math.max(...Object.values(o));
    const until = async (pred, ms) => {
      const t0 = performance.now();
      while (performance.now() - t0 < ms) { if (pred()) return true; await wait(40); }
      return pred();
    };
    const box = () => avatar.getBoundingClientRect();
    const aimTo = (nx, ny) => {
      const r = box();
      const ax = r.left + r.width / 2;
      const ay = r.top + r.height * 0.46;
      const sx = Math.max(r.width, 220) * 0.95;
      const sy = Math.max(r.height, 260) * 0.9;
      hero.dispatchEvent(new PointerEvent("pointermove", {
        clientX: ax + nx * sx, clientY: ay + ny * sy, pointerType: "mouse", bubbles: true
      }));
    };
    const settleDir = async (nx, ny, key, ms = 1600) => {
      aimTo(nx, ny);
      const el = avatar.querySelector('.avatar-face[data-face="' + key + '"]');
      let captured = null;
      await until(() => {
        if (avatar.dataset.face !== "gaze") return false;
        if (Number(getComputedStyle(el).opacity) <= 0.999) return false;
        captured = opacities();
        return true;
      }, ms);
      return captured || opacities();
    };
    const layers = faces();
    const firstImg = avatar.querySelector(".avatar-frame img");
    const layersReady = layers.every((i) => i.complete && i.naturalWidth > 0);
    const layerInfo = layers.map((i) => ({ face: i.dataset.face, gaze: i.dataset.gaze || null, nw: i.naturalWidth }));
    const rightOps = await settleDir(0.8, 0, "gaze-right");
    const leftOps = await settleDir(-0.8, 0, "gaze-left");
    const upOps = await settleDir(0, -0.8, "gaze-up");
    const downOps = await settleDir(0, 0.8, "gaze-down");
    const diagTheta = 22.5 * Math.PI / 180;
    aimTo(Math.cos(diagTheta) * 0.55, Math.sin(diagTheta) * 0.55);
    let diagOps = null;
    await until(() => {
      if (avatar.dataset.face !== "gaze") return false;
      const o = opacities();
      const sum = gazeSum(o);
      const ok = Math.abs(o["gaze-right"] - 0.5) < 0.08 && Math.abs(o["gaze-down-right"] - 0.5) < 0.08 && sum > 0.9 && sum <= 1.05;
      if (ok) diagOps = o;
      return ok;
    }, 1800);
    if (!diagOps) diagOps = opacities();
    const diagSum = gazeSum(diagOps);
    aimTo(0, 0);
    const centreReached = await until(() => avatar.dataset.face === "neutral" && maxGaze(opacities()) < 0.05, 1500);
    const centreOps = opacities();
    const centreFace = avatar.dataset.face;
    const seenReactions = [];
    const reactionChecks = [];
    let lastReaction = "";
    for (let i = 0; i < 4; i += 1) {
      const r = box();
      avatar.dispatchEvent(new MouseEvent("click", { clientX: r.left + r.width / 2, clientY: r.top + r.height / 2, bubbles: true }));
      await wait(60);
      const f = avatar.dataset.face;
      const ops = opacities();
      const onNow = on();
      reactionChecks.push({ face: f, on: onNow, gazeMax: maxGaze(ops) });
      if (!seenReactions.includes(f)) seenReactions.push(f);
      lastReaction = f;
      if (i < 3) await until(() => on().length === 0, 2600);
    }
    aimTo(0.8, 0);
    let resumeFace = "";
    let resumeOps = {};
    let resumeOn = [];
    const resumed = await until(() => {
      const ops = opacities();
      const ok = on().length === 0 && avatar.dataset.face === "gaze" && ops["gaze-right"] > 0.9;
      if (ok) {
        resumeFace = avatar.dataset.face;
        resumeOps = ops;
        resumeOn = on();
      }
      return ok;
    }, 3400);
    hero.dispatchEvent(new PointerEvent("pointerleave", { pointerType: "mouse", bubbles: true }));
    let restFace = "";
    const restReached = await until(() => {
      const ok = avatar.dataset.face === "neutral" && maxGaze(opacities()) < 0.05;
      if (ok) restFace = avatar.dataset.face;
      return ok;
    }, 1600);
    const restOps = opacities();
    let blinkSeen = false;
    let blinkReturned = false;
    let blinkOn = [];
    let blinkGazeMax = 1;
    const t0 = performance.now();
    while (performance.now() - t0 < 9000) {
      if (avatar.dataset.face === "blink") {
        blinkSeen = true;
        blinkOn = on();
        blinkGazeMax = maxGaze(opacities());
        await wait(450);
        blinkReturned = avatar.dataset.face !== "blink";
        break;
      }
      await wait(40);
    }
    return {
      layers: layers.length, layersReady, firstImgClass: firstImg && firstImg.className, layerInfo,
      rightOps, leftOps, upOps, downOps, diagOps, diagSum, centreOps, centreFace, centreReached,
      seenReactions, reactionChecks, lastReaction, resumed, resumeFace, resumeOps, resumeOn,
      restFace, restOps, restReached, blinkSeen, blinkReturned, blinkOn, blinkGazeMax
    };
  })()`);
  report.face = face;
  const gazeAngles = ["gaze-right", "gaze-down-right", "gaze-down", "gaze-down-left", "gaze-left", "gaze-up-left", "gaze-up", "gaze-up-right"];
  const domGazeAngles = gazeAngles.every((name) => face.layerInfo.some((l) => l.face === name && l.gaze === String(gazeAngles.indexOf(name) * 45)));
  check("avatar face layers decode", face.layers === 13 && face.layersReady === true && String(face.firstImgClass).includes("avatar-base") && domGazeAngles, JSON.stringify([face.layers, face.layersReady, face.firstImgClass, domGazeAngles]));
  check(
    "avatar eyes follow the cursor",
    face.rightOps["gaze-right"] > 0.9 && face.rightOps["gaze-up"] < 0.05 && face.rightOps["gaze-down"] < 0.05 &&
      face.leftOps["gaze-left"] > 0.9 && face.leftOps["gaze-up"] < 0.05 && face.leftOps["gaze-down"] < 0.05 &&
      face.upOps["gaze-up"] > 0.9 && face.downOps["gaze-down"] > 0.9 &&
      face.centreReached === true && face.centreFace === "neutral" && Math.max(...Object.values(face.centreOps)) < 0.05,
    JSON.stringify({ right: face.rightOps, left: face.leftOps, up: face.upOps, down: face.downOps, centre: face.centreOps, centreFace: face.centreFace })
  );
  check(
    "avatar eyes blend diagonals",
    face.diagOps["gaze-right"] > 0.15 && face.diagOps["gaze-down-right"] > 0.15 && face.diagSum >= 0.8 && face.diagSum <= 1.05,
    JSON.stringify({ diag: face.diagOps, sum: face.diagSum })
  );
  check(
    "avatar click cycles face reactions",
    ["wink", "surprised", "smile", "smirk"].every((f) => face.seenReactions.includes(f)) &&
      face.reactionChecks.length === 4 &&
      face.reactionChecks.every((r) => r.on.length === 1 && r.on[0] === r.face && r.gazeMax < 0.05),
    JSON.stringify({ seen: face.seenReactions, checks: face.reactionChecks })
  );
  check(
    "avatar gaze resumes after reactions",
    face.resumed === true && face.resumeFace === "gaze" && face.resumeOps["gaze-right"] > 0.9 && face.resumeOn.length === 0,
    JSON.stringify({ resumed: face.resumed, face: face.resumeFace, ops: face.resumeOps, on: face.resumeOn })
  );
  check("avatar settles to neutral gaze", face.restReached === true && face.restFace === "neutral" && Math.max(...Object.values(face.restOps)) < 0.05, JSON.stringify({ face: face.restFace, ops: face.restOps }));
  check(
    "avatar blinks on its own",
    face.blinkSeen === true && face.blinkReturned === true && face.blinkOn.join() === "blink" && face.blinkGazeMax < 0.05,
    JSON.stringify([face.blinkSeen, face.blinkReturned, face.blinkOn, face.blinkGazeMax, face.restFace])
  );

  const rootDir = resolve("index.html", "..");
  let manifest = null;
  try { manifest = JSON.parse(readFileSync(join(rootDir, "manifest.webmanifest"), "utf8")); } catch { /* missing */ }
  const manifestIcons = manifest ? manifest.icons.every((i) => existsSync(join(rootDir, i.src))) : false;
  report.pwa = { name: manifest && manifest.name, display: manifest && manifest.display, icons: manifestIcons, sw: existsSync(join(rootDir, "sw.js")) };
  check("pwa manifest valid", Boolean(manifest && manifest.name && manifest.display === "standalone" && manifest.start_url && manifestIcons), JSON.stringify(report.pwa));
  check("service worker file present", existsSync(join(rootDir, "sw.js")), "missing sw.js");
  if (/^https?:/.test(PAGE)) {
    const sw = await evaluate(cdp, `(async () => {
      if (!("serviceWorker" in navigator)) return { supported: false };
      for (let i = 0; i < 40; i += 1) {
        const reg = await navigator.serviceWorker.getRegistration();
        if (reg && reg.active) return { supported: true, scope: reg.scope, active: true };
        await new Promise((r) => setTimeout(r, 150));
      }
      return { supported: true, active: false };
    })()`);
    report.serviceWorker = sw;
    check("service worker controls the page", sw.active === true, JSON.stringify(sw));
  }

  if (shotPath) {
    if (args.includes("--flip")) {
      await evaluate(cdp, `document.getElementById("theme-toggle").click(); true`);
      await delay(300);
    }
    const at = arg("--at");
    if (args.includes("--react")) {
      await evaluate(cdp, `(() => {
        const r = document.getElementById("hero-avatar").getBoundingClientRect();
        document.querySelector(".hero").dispatchEvent(new PointerEvent("pointermove", { clientX: r.left + r.width * 0.88, clientY: r.top + r.height * 0.18, pointerType: "mouse", bubbles: true }));
        return true;
      })()`);
      await delay(900);
    }
    if (args.includes("--boop")) {
      await evaluate(cdp, `(() => {
        const a = document.getElementById("hero-avatar");
        a.dispatchEvent(new MouseEvent("click", { clientX: innerWidth / 2, clientY: innerHeight / 2, bubbles: true }));
        return true;
      })()`);
      await delay(500);
    }
    if (args.includes("--open")) {
      await evaluate(cdp, `window.scrollTo(0, 0); document.querySelector(".card-open").click(); true`);
      await delay(500);
    } else if (at) {
      await evaluate(cdp, `document.querySelector(${JSON.stringify(at)}).scrollIntoView({ block: "start" }); true`);
      await delay(900);
    } else {
      await evaluate(cdp, `window.scrollTo(0, 0); true`);
      await delay(250);
    }
    const shot = await cdp.send("Page.captureScreenshot", { format: "png", captureBeyondViewport: full });
    writeFileSync(shotPath, Buffer.from(shot.data, "base64"));
    report.screenshot = shotPath;
  }

  cdp.ws.close();
} catch (error) {
  fail.push(`harness: ${error.message}`);
} finally {
  chrome.kill();
}

report.verdict = fail.length === 0 ? "PASS" : "FAIL";
console.log(JSON.stringify(report, null, 2));
if (fail.length) {
  console.error("\nFAILURES:\n" + fail.join("\n"));
  process.exitCode = 1;
}
