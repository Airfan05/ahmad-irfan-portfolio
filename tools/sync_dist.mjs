/* Copies the publish whitelist into dist/ and the native app asset folders. */
import { cpSync, mkdirSync, rmSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const FILES = [
  "index.html",
  "manifest.webmanifest",
  "sw.js",
  "assets/app.js",
  "assets/styles.css",
  "assets/avatar.webp",
  "assets/faces/gaze-right.webp",
  "assets/faces/gaze-up-right.webp",
  "assets/faces/gaze-up.webp",
  "assets/faces/gaze-up-left.webp",
  "assets/faces/gaze-left.webp",
  "assets/faces/gaze-down-left.webp",
  "assets/faces/gaze-down.webp",
  "assets/faces/gaze-down-right.webp",
  "assets/faces/blink.webp",
  "assets/faces/wink.webp",
  "assets/faces/smile.webp",
  "assets/faces/surprised.webp",
  "assets/faces/smirk.webp",
  "assets/portrait.webp",
  "assets/resume.pdf",
  "assets/fonts/bricolage.woff2",
  "assets/fonts/instrument.woff2",
  "assets/fonts/instrument-italic.woff2",
  "data/projects.js",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/maskable-512.png",
  "icons/apple-touch-icon.png",
  "icons/favicon-32.png",
];

const targets = [
  join(ROOT, "dist"),
  join(ROOT, "native", "android", "app", "src", "main", "assets", "www"),
  join(ROOT, "native", "windows", "PortfolioApp", "www"),
];

for (const target of targets) {
  rmSync(target, { recursive: true, force: true });
  for (const rel of FILES) {
    const dest = join(target, rel);
    mkdirSync(dirname(dest), { recursive: true });
    cpSync(join(ROOT, rel), dest);
  }
  console.log(`synced ${FILES.length} files -> ${target}`);
}
