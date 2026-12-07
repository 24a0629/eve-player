import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (name) => fs.readFileSync(path.join(root, name), "utf8");

test("Foundation 44 version and Phase 0 status are consistent", () => {
  const pkg = JSON.parse(read("package.json"));
  assert.equal(pkg.version, "5.0.0-foundation44");
  assert.match(read("index.html"), /Foundation 44/);
  assert.match(read("sw.js"), /eve-player-v5-foundation44/);
  assert.match(read("README.md"), /Phase 0は継続中/);
  assert.match(read("docs/V5_INTERNAL_AUDIT.md"), /Phase 0 remains open/);
  assert.match(read("docs/V5_DATA_INVENTORY_FOUNDATION42.md"), /Phase 0/);
});

test("all static app ID selectors exist in the HTML snapshot", () => {
  const html = read("index.html");
  const app = read("assets/js/app.js");
  const ids = new Set([...html.matchAll(/\bid=["']([^"']+)["']/g)].map(m => m[1]));
  const selectors = new Set([...app.matchAll(/\$\(["']#([^"']+)["']\)/g)].map(m => m[1]));
  const missing = [...selectors].filter(id => !ids.has(id));
  assert.deepEqual(missing, []);
  assert.equal(ids.size, 67);
  assert.equal(selectors.size, 61);
});

test("Service Worker app shell references existing local files", () => {
  const sw = read("sw.js");
  const shell = sw.match(/const APP_SHELL=\[(.*?)\];/s)?.[1] ?? "";
  const paths = [...shell.matchAll(/["'](\.\/[^"']+)["']/g)].map(m => m[1]);
  assert.ok(paths.length >= 25);
  for (const item of paths) {
    if (item === "./") continue;
    assert.ok(fs.existsSync(path.join(root, item)), `Missing app shell file: ${item}`);
  }
});
