/* Renders the page from data/projects.js and handles the interactions. */
(() => {
  "use strict";

  const DATA = window.PORTFOLIO;
  const P = DATA.profile;
  const TINTS = {
    agents: "#ffb020",
    product: "#35d399",
    web: "#7aa2ff",
    tools: "#c8a6ff",
    creative: "#ff7a59",
    coursework: "#9aa0a6",
  };
  const LABELS = Object.fromEntries(DATA.categories.map((c) => [c.id, c.label]));

  // Interleaved so the grid reads across fields instead of in category blocks.
  const ORDER = [
    "krew", "shop-autopilot", "kenduri", "panda-short", "resume-gap", "cuff", "drainguard",
    "jarvis", "sip-deck", "parfait", "krew-api", "niagapilot", "locca", "toybox-short",
    "openduet", "curriculum", "sprout", "sign-language", "omniconvert", "no10-cafe",
    "council", "irc", "tunnel", "agentic-firewall", "medisync", "portfolio", "orchestrator",
    "energy-titans", "tm-parser", "mechamate",
  ];
  const PROJECTS = ORDER
    .map((id) => DATA.projects.find((p) => p.id === id))
    .filter(Boolean)
    .concat(DATA.projects.filter((p) => !ORDER.includes(p.id)));

  const $ = (sel) => document.querySelector(sel);
  const root = document.documentElement;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const state = { category: "all", query: "" };
  let lastTrigger = null;

  /* ---------- static content ---------- */

  function fillProfile() {
    document.title = `${P.name} · AI systems, built and proven`;
    $("#year").textContent = String(new Date().getFullYear());
    $("#method-lead").textContent = P.method.sub;
    $("#about-body").innerHTML = P.about
      .map((para) => `<p>${escapeHtml(para)}</p>`)
      .join("");

    const mail = $("#mail-link");
    mail.href = `mailto:${P.email}`;
    mail.firstChild.textContent = `${P.email} `;
    $("#linkedin-link").href = P.linkedin;
    $("#resume-link").href = P.resume;

    $("#skills").innerHTML = P.skills
      .map(
        (group) => `
        <div class="skill-row">
          <dt>${escapeHtml(group.group)}</dt>
          <dd>${group.items.map((i) => `<span>${escapeHtml(i)}</span>`).join(" ")}</dd>
        </div>`
      )
      .join("");

    $("#education").innerHTML = P.education
      .map(
        (e) => `
        <li>
          <p class="tl-school">${escapeHtml(e.school)}</p>
          <p class="tl-detail">${escapeHtml(e.detail)}</p>
          <p class="tl-note">${escapeHtml(e.note)}</p>
        </li>`
      )
      .join("");

    $("#awards").innerHTML = P.achievements
      .map((a) => `<li>${escapeHtml(a)}</li>`)
      .join("");

    $("#steps").innerHTML = P.method.steps
      .map(
        (s, i) => `
        <li class="step">
          <span class="step-num">${String(i + 1).padStart(2, "0")}</span>
          <div>
            <h3>${escapeHtml(s.title)}</h3>
            <p>${escapeHtml(s.body)}</p>
          </div>
        </li>`
      )
      .join("");
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (c) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
    }[c]));
  }

  /* ---------- filters ---------- */

  function counts() {
    const map = { all: PROJECTS.length };
    DATA.categories.forEach((c) => { map[c.id] = 0; });
    PROJECTS.forEach((p) => { map[p.category] = (map[p.category] || 0) + 1; });
    return map;
  }

  function renderChips() {
    const map = counts();
    const chips = [{ id: "all", label: "All work" }, ...DATA.categories];
    $("#chips").innerHTML = chips
      .map(
        (c) => `
        <button class="chip" type="button" data-cat="${c.id}"
          aria-pressed="${state.category === c.id}">
          ${escapeHtml(c.label)}<span class="chip-count">${map[c.id] || 0}</span>
        </button>`
      )
      .join("");
  }

  // Updates in place so keyboard focus stays on the chip that was pressed.
  function syncChips() {
    $("#chips").querySelectorAll(".chip").forEach((chip) => {
      chip.setAttribute("aria-pressed", String(chip.dataset.cat === state.category));
    });
  }

  function matches(project) {
    if (state.category !== "all" && project.category !== state.category) return false;
    if (!state.query) return true;
    const hay = [project.name, project.tagline, project.summary, project.stack.join(" "), LABELS[project.category]]
      .join(" ")
      .toLowerCase();
    return state.query
      .toLowerCase()
      .split(/\s+/)
      .filter(Boolean)
      .every((word) => hay.includes(word));
  }

  function renderGrid() {
    const list = PROJECTS.filter(matches);
    const grid = $("#grid");
    grid.innerHTML = list
      .map((p, i) => {
        const tint = TINTS[p.category] || "var(--muted)";
        const wide = i === 0 && list.length > 2 ? " card--wide" : "";
        return `
          <button class="card card-open${wide}" type="button" data-id="${p.id}"
            style="--tint:${tint};--rd:${Math.min(i, 9) * 45}ms" aria-haspopup="dialog"
            aria-label="Open ${escapeHtml(p.name)}: ${escapeHtml(p.tagline)}">
            <span class="plate">
              <span class="plate-top">
                <span class="plate-cat"><span class="dot"></span>${escapeHtml(LABELS[p.category] || p.category)}</span>
                <span>${escapeHtml(p.year)}</span>
              </span>
              <span class="plate-word">${escapeHtml(p.name)}</span>
              <span class="plate-index" aria-hidden="true">${String(i + 1).padStart(2, "0")}</span>
            </span>
            <span class="card-body">
              <span class="card-tagline">${escapeHtml(p.tagline)}</span>
              <span class="card-meta">
                <span class="stack-mini">${escapeHtml(p.stack.slice(0, 3).join(" · "))}</span>
                <span class="status"><span class="dot"></span>${escapeHtml(p.status)}</span>
                <span class="arrow" aria-hidden="true">
                  <svg viewBox="0 0 24 24"><path d="M7 17 17 7M9 7h8v8"/></svg>
                </span>
              </span>
            </span>
          </button>`;
      })
      .join("");

    $("#result-count").textContent = `${list.length} project${list.length === 1 ? "" : "s"}`;
    $("#empty").hidden = list.length > 0;
    watchReveals(grid);
  }

  function refresh() {
    renderGrid();
  }

  /* ---------- dialog ---------- */

  function openProject(id) {
    const p = DATA.projects.find((x) => x.id === id);
    if (!p) return;
    $("#dialog-kicker").textContent = `${LABELS[p.category] || p.category} · ${p.year} · ${p.status}`;
    $("#dialog-title").textContent = p.name;
    $("#dialog-tagline").textContent = p.tagline;
    $("#dialog-summary").textContent = p.summary;
    $("#dialog-list").innerHTML = p.highlights.map((h) => `<li>${escapeHtml(h)}</li>`).join("");
    $("#dialog-proof").textContent = p.proof ? `Evidence: ${p.proof}` : "";
    $("#dialog-stack").innerHTML = p.stack.map((s) => `<li>${escapeHtml(s)}</li>`).join("");
    const dialog = $("#project-dialog");
    dialog.showModal();
    dialog.querySelector(".dialog-inner").scrollTop = 0;
    $("#dialog-close").focus();
  }

  function closeDialog() {
    $("#project-dialog").close();
  }

  /* ---------- theme ---------- */

  function applyTheme(theme) {
    root.dataset.theme = theme;
    const btn = $("#theme-toggle");
    btn.setAttribute("aria-pressed", String(theme === "light"));
    btn.setAttribute("aria-label", theme === "light" ? "Switch to dark theme" : "Switch to light theme");
  }

  function initTheme() {
    const saved = localStorage.getItem("irfan-theme");
    const preferLight = window.matchMedia("(prefers-color-scheme: light)").matches;
    applyTheme(saved || (preferLight ? "light" : "dark"));
  }

  /* ---------- reactive avatar ---------- */

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function initAvatar() {
    const hero = $(".hero");
    const avatar = $("#hero-avatar");
    const stage = $(".avatar-stage");
    const spot = $("#hero-spot");
    const ring = $(".avatar-ring");
    const out = $("#mood-text");
    if (!hero || !avatar || !stage) return;

    const idle = [
      "Reading the diff",
      "Skipping the hype",
      "Naming the failure",
      "Checking the receipt",
      "Choosing the boring fix",
    ];
    const hover = ["Following your cursor", "Right there. Good aim.", "Watching your pointer"];
    const boops = [
      "Hi. You clicked.",
      "That tickled the polygons.",
      "Careful, I am only pixels.",
      "Noted. Say hi below.",
    ];
    let moodIndex = 0;
    let boopIndex = 0;
    let moodTimer = 0;
    let resetTimer = 0;

    function startMood() {
      if (reduceMotion) return;
      clearInterval(moodTimer);
      moodTimer = setInterval(() => {
        moodIndex = (moodIndex + 1) % idle.length;
        if (out) out.textContent = idle[moodIndex];
      }, 4200);
    }

    function say(text, holdMs) {
      if (!out) return;
      out.textContent = text;
      clearTimeout(resetTimer);
      if (holdMs) {
        resetTimer = setTimeout(() => {
          clearInterval(moodTimer);
          startMood();
        }, holdMs);
      }
    }
    startMood();

    /* Face rig: eight directional gaze layers blend around the full circle from
       the smoothed pointer vector, while blinks and reactions take over one layer. */
    const pos = { x: 0, y: 0, tx: 0, ty: 0 };
    const faces = {};
    avatar.querySelectorAll(".avatar-face").forEach((img) => { faces[img.dataset.face] = img; });
    const gazeLayers = [...avatar.querySelectorAll(".avatar-face[data-gaze]")]
      .map((img) => ({ img, deg: Number(img.dataset.gaze), last: 0 }))
      .sort((a, b) => a.deg - b.deg);
    gazeLayers.forEach((layer) => { layer.img.style.opacity = "0"; });
    const reactions = ["wink", "surprised", "smile", "smirk"];
    let blink = "";
    let reaction = "";
    let reactionSticky = false;
    let overrideShown = "";
    let idleGaze = null;
    let reactionIndex = 0;
    let reactionTimer = 0;
    let blinkTimer = 0;
    let blinkOpenTimer = 0;
    let idleFaceTimer = 0;
    let idleGazeTimer = 0;
    let lastPointerAt = 0;

    const setFaceLabel = (name) => {
      if (avatar.dataset.face !== name) avatar.dataset.face = name;
    };
    const setGazeOpacity = (layer, value) => {
      const next = Math.round(clamp(value, 0, 1) * 1000) / 1000;
      if (layer.last === next) return;
      layer.last = next;
      layer.img.style.opacity = String(next);
    };
    const clearGazeLayers = () => {
      gazeLayers.forEach((layer) => setGazeOpacity(layer, 0));
    };
    const smoothstep = (edge0, edge1, value) => {
      const t = clamp((value - edge0) / (edge1 - edge0), 0, 1);
      return t * t * (3 - 2 * t);
    };

    const renderFace = () => {
      const override = reaction || blink;
      if (override !== overrideShown) {
        overrideShown = override;
        Object.keys(faces).forEach((name) => {
          faces[name].classList.toggle("is-on", Boolean(override) && name === override);
        });
      }
      if (override) {
        clearGazeLayers();
        setFaceLabel(override);
        return;
      }
      let theta;
      let strength;
      if (idleGaze) {
        theta = idleGaze.angle;
        strength = 1;
      } else {
        strength = smoothstep(0.10, 0.32, Math.hypot(pos.x, pos.y));
        theta = (Math.atan2(pos.y, pos.x) * 180 / Math.PI + 360) % 360;
      }
      if (strength <= 0.001) {
        clearGazeLayers();
        setFaceLabel("neutral");
        return;
      }
      const lower = Math.min(7, Math.floor(theta / 45));
      const frac = (theta - lower * 45) / 45;
      gazeLayers.forEach((layer, index) => {
        let value = 0;
        if (index === lower) value = strength * (1 - frac);
        else if (index === (lower + 1) % 8) value = strength * frac;
        setGazeOpacity(layer, value);
      });
      setFaceLabel("gaze");
    };

    const react = (name, holdMs, sticky) => {
      if (reduceMotion || !faces[name]) return;
      reaction = name;
      reactionSticky = Boolean(sticky);
      if (idleGaze) {
        idleGaze = null;
        clearTimeout(idleGazeTimer);
      }
      renderFace();
      clearTimeout(reactionTimer);
      reactionTimer = setTimeout(() => {
        reaction = "";
        reactionSticky = false;
        renderFace();
      }, holdMs);
    };

    const blinkOnce = () => {
      if (reduceMotion || reaction || blink) return;
      blink = "blink";
      renderFace();
      clearTimeout(blinkOpenTimer);
      blinkOpenTimer = setTimeout(() => {
        blink = "";
        renderFace();
      }, 115 + Math.random() * 45);
    };

    const scheduleBlink = (delay) => {
      clearTimeout(blinkTimer);
      blinkTimer = setTimeout(() => {
        if (reaction || blink) { scheduleBlink(650); return; }
        blinkOnce();
        if (Math.random() < 0.22) setTimeout(blinkOnce, 260);
        scheduleBlink(2300 + Math.random() * 3200);
      }, delay);
    };

    const scheduleIdleFace = () => {
      clearTimeout(idleFaceTimer);
      idleFaceTimer = setTimeout(() => {
        if (!reaction && !blink && Date.now() - lastPointerAt > 2600) {
          const pick = ["smirk", "smile", "gaze"][Math.floor(Math.random() * 3)];
          if (pick === "gaze") {
            idleGaze = { angle: Math.random() * 360 };
            renderFace();
            clearTimeout(idleGazeTimer);
            idleGazeTimer = setTimeout(() => {
              if (idleGaze) { idleGaze = null; renderFace(); }
            }, 1100 + Math.random() * 500);
          } else {
            react(pick, 1300 + Math.random() * 500, false);
          }
        }
        scheduleIdleFace();
      }, 4200 + Math.random() * 3200);
    };

    if (!reduceMotion) {
      scheduleBlink(900 + Math.random() * 700);
      scheduleIdleFace();
    }

    let raf = 0;
    let releaseTimer = 0;
    let lastFrame = 0;

    const apply = () => {
      hero.style.setProperty("--px", pos.x.toFixed(3));
      hero.style.setProperty("--py", pos.y.toFixed(3));
      renderFace();
    };

    const step = (now) => {
      raf = 0;
      const dt = lastFrame ? clamp(now - lastFrame, 8, 100) : 16;
      lastFrame = now;
      const k = 1 - Math.exp(-dt / 115);
      pos.x += (pos.tx - pos.x) * k;
      pos.y += (pos.ty - pos.y) * k;
      if (Math.abs(pos.tx - pos.x) < 0.003 && Math.abs(pos.ty - pos.y) < 0.003) {
        pos.x = pos.tx;
        pos.y = pos.ty;
        apply();
        lastFrame = 0;
        return;
      }
      apply();
      raf = requestAnimationFrame(step);
    };
    const kick = () => { if (!raf) raf = requestAnimationFrame(step); };

    const aim = (clientX, clientY) => {
      if (idleGaze) {
        idleGaze = null;
        clearTimeout(idleGazeTimer);
      }
      const r = avatar.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height * 0.46;
      pos.tx = clamp((clientX - cx) / (Math.max(r.width, 220) * 0.95), -1, 1);
      pos.ty = clamp((clientY - cy) / (Math.max(r.height, 260) * 0.9), -1, 1);
      lastPointerAt = Date.now();
      if (reaction && !reactionSticky) {
        clearTimeout(reactionTimer);
        reaction = "";
      }
      kick();
    };

    const rest = (delay = 0) => {
      clearTimeout(releaseTimer);
      releaseTimer = setTimeout(() => {
        pos.tx = 0;
        pos.ty = 0;
        kick();
      }, delay);
    };

    const spotAt = (clientX, clientY) => {
      if (!spot) return;
      const hr = hero.getBoundingClientRect();
      spot.style.setProperty("--sx", `${(clientX - hr.left).toFixed(0)}px`);
      spot.style.setProperty("--sy", `${(clientY - hr.top).toFixed(0)}px`);
      spot.classList.add("is-live");
    };

    if (!reduceMotion) {
      hero.addEventListener("pointermove", (event) => {
        if (event.pointerType === "touch") return;
        aim(event.clientX, event.clientY);
        spotAt(event.clientX, event.clientY);
      });
      hero.addEventListener("pointerleave", () => {
        lastPointerAt = Date.now();
        rest(0);
        if (spot) spot.classList.remove("is-live");
      });
      avatar.addEventListener("pointerenter", (event) => {
        if (event.pointerType === "touch") return;
        say(hover[Math.floor(Math.random() * hover.length)], 2200);
        react("smile", 1200, true);
      });

      const touchAim = (event) => {
        const t = event.touches && event.touches[0];
        if (!t) return;
        clearTimeout(releaseTimer);
        aim(t.clientX, t.clientY);
        spotAt(t.clientX, t.clientY);
      };
      hero.addEventListener("touchstart", touchAim, { passive: true });
      hero.addEventListener("touchmove", touchAim, { passive: true });
      hero.addEventListener("touchend", () => {
        rest(650);
        if (spot) spot.classList.remove("is-live");
      }, { passive: true });
      hero.addEventListener("touchcancel", () => {
        rest(0);
        if (spot) spot.classList.remove("is-live");
      }, { passive: true });
    }

    function boop(clientX, clientY) {
      lastPointerAt = Date.now();
      say(boops[boopIndex % boops.length], 2800);
      boopIndex += 1;
      if (reduceMotion) return;
      const pick = reactions[reactionIndex % reactions.length];
      reactionIndex += 1;
      react(pick, pick === "smile" ? 1700 : 1450, true);
      avatar.classList.remove("is-booped");
      void avatar.offsetWidth;
      avatar.classList.add("is-booped");
      if (ring) {
        if (typeof clientX === "number") {
          const sr = stage.getBoundingClientRect();
          ring.style.left = `${(clientX - sr.left).toFixed(0)}px`;
          ring.style.top = `${(clientY - sr.top).toFixed(0)}px`;
        } else {
          ring.style.left = "50%";
          ring.style.top = "46%";
        }
        ring.classList.remove("is-ping");
        void ring.offsetWidth;
        ring.classList.add("is-ping");
      }
      pos.tx = pos.tx >= 0 ? 0.35 : -0.35;
      pos.ty = -0.25;
      kick();
      if (typeof clientX !== "number") rest(380);
    }

    avatar.addEventListener("animationend", (event) => {
      if (event.animationName === "boop") avatar.classList.remove("is-booped");
    });
    avatar.addEventListener("click", (event) => boop(event.clientX, event.clientY));
    avatar.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        boop();
      }
    });
  }

  /* ---------- living page details ---------- */

  function initDust() {
    const host = $("#hero-dust");
    if (!host || reduceMotion) return;
    const spots = [
      [8, 62, 4, 13, 0, 22], [16, 38, 2.5, 17, 3, -16], [24, 74, 3, 15, 6, 18],
      [33, 30, 2, 19, 1, -24], [41, 66, 3.5, 14, 8, 14], [49, 22, 2.5, 16, 4, -12],
      [57, 70, 2, 18, 10, 20], [64, 34, 3, 13, 2, -18], [71, 60, 4, 15, 7, 26],
      [78, 28, 2.5, 17, 5, -14], [85, 68, 3, 14, 9, 16], [92, 40, 2, 20, 0, -20],
      [12, 20, 2, 21, 11, 12], [88, 82, 3, 16, 4, -22],
    ];
    host.innerHTML = spots
      .map(([x, y, s, d, dl, dx]) =>
        `<span class="dust" style="--x:${x}%;--y:${y}%;--s:${s}px;--d:${d}s;--dl:-${dl}s;--dx:${dx}px"></span>`)
      .join("");
  }

  function initSpotlight() {
    const grid = $("#grid");
    if (!grid || reduceMotion) return;
    const tiltKeys = ["--rx", "--ry", "--px", "--py", "--mx", "--my"];
    grid.addEventListener("pointermove", (event) => {
      if (event.pointerType === "touch") return;
      const card = event.target.closest(".card");
      if (!card) return;
      const r = card.getBoundingClientRect();
      const nx = clamp(((event.clientX - r.left) / r.width) * 2 - 1, -1, 1);
      const ny = clamp(((event.clientY - r.top) / r.height) * 2 - 1, -1, 1);
      card.style.setProperty("--rx", `${(-ny * 4.5).toFixed(2)}deg`);
      card.style.setProperty("--ry", `${(nx * 5.5).toFixed(2)}deg`);
      card.style.setProperty("--px", nx.toFixed(3));
      card.style.setProperty("--py", ny.toFixed(3));
      card.style.setProperty("--mx", `${(((event.clientX - r.left) / r.width) * 100).toFixed(1)}%`);
      card.style.setProperty("--my", `${(((event.clientY - r.top) / r.height) * 100).toFixed(1)}%`);
      const plate = card.querySelector(".plate");
      const pr = plate.getBoundingClientRect();
      plate.style.setProperty("--mx", `${(((event.clientX - pr.left) / pr.width) * 100).toFixed(1)}%`);
      plate.style.setProperty("--my", `${(((event.clientY - pr.top) / pr.height) * 100).toFixed(1)}%`);
    });
    grid.addEventListener("pointerout", (event) => {
      if (event.pointerType === "touch") return;
      const card = event.target.closest(".card");
      if (!card) return;
      if (event.relatedTarget && card.contains(event.relatedTarget)) return;
      tiltKeys.forEach((key) => card.style.removeProperty(key));
    });
  }

  function initProgress() {
    const bar = $("#progress");
    const header = $(".bar");
    if (!bar || !header) return;
    let ticking = false;
    const update = () => {
      ticking = false;
      const max = root.scrollHeight - window.innerHeight;
      const p = max > 0 ? clamp(window.scrollY / max, 0, 1) : 0;
      bar.style.setProperty("--progress", p.toFixed(4));
      header.classList.toggle("is-stuck", window.scrollY > 12);
    };
    window.addEventListener("scroll", () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(update);
    }, { passive: true });
    window.addEventListener("resize", update);
    update();
  }

  function initInstall() {
    const btn = $("#install-btn");
    if (!btn) return;
    let prompt = null;
    window.addEventListener("beforeinstallprompt", (event) => {
      event.preventDefault();
      prompt = event;
      btn.hidden = false;
    });
    btn.addEventListener("click", async () => {
      if (!prompt) return;
      prompt.prompt();
      try { await prompt.userChoice; } catch { /* dismissed */ }
      prompt = null;
      btn.hidden = true;
    });
    window.addEventListener("appinstalled", () => {
      prompt = null;
      btn.hidden = true;
    });
    if (window.matchMedia("(display-mode: standalone)").matches) btn.hidden = true;
  }

  function initSW() {
    if (!("serviceWorker" in navigator) || !/^https?:$/.test(location.protocol)) return;
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("sw.js").catch(() => {});
    });
  }

  const observer = "IntersectionObserver" in window
    ? new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-in");
              observer.unobserve(entry.target);
            }
          });
        },
        { rootMargin: "0px 0px -2% 0px", threshold: 0.04 }
      )
    : null;

  function watchReveals(scope) {
    if (!observer) return;
    const nodes = (scope || document).querySelectorAll(
      ".card, .about-copy > *, .facts > *, .contact > *, .step"
    );
    nodes.forEach((node) => {
      if (node.classList.contains("js-reveal")) return;
      if (node.getBoundingClientRect().top < window.innerHeight * 0.92) return;
      node.classList.add("js-reveal");
      observer.observe(node);
    });
  }

  /* ---------- wiring ---------- */

  function bind() {
    $("#chips").addEventListener("click", (event) => {
      const chip = event.target.closest(".chip");
      if (!chip) return;
      state.category = chip.dataset.cat;
      syncChips();
      refresh();
    });

    $("#search").addEventListener("input", (event) => {
      state.query = event.target.value.trim();
      refresh();
    });

    $("#grid").addEventListener("click", (event) => {
      const card = event.target.closest(".card-open");
      if (!card) return;
      lastTrigger = card;
      openProject(card.dataset.id);
    });

    $("#dialog-close").addEventListener("click", closeDialog);
    $("#project-dialog").addEventListener("click", (event) => {
      if (event.target === $("#project-dialog")) closeDialog();
    });
    $("#project-dialog").addEventListener("close", () => {
      if (lastTrigger) lastTrigger.focus();
      lastTrigger = null;
    });

    $("#theme-toggle").addEventListener("click", () => {
      const next = root.dataset.theme === "light" ? "dark" : "light";
      applyTheme(next);
      localStorage.setItem("irfan-theme", next);
    });
  }

  initTheme();
  fillProfile();
  renderChips();
  refresh();
  bind();
  initAvatar();
  initDust();
  initSpotlight();
  initProgress();
  initInstall();
  initSW();
  watchReveals(document);
})();
