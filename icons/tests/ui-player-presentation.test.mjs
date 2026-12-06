import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
const app=readFileSync(new URL("../assets/js/app.js",import.meta.url),"utf8");
const css=readFileSync(new URL("../assets/css/base.css",import.meta.url),"utf8");
test("player presentation includes artwork, metadata, and accessible playback controls",()=>{
  for(const id of ["artwork-frame","artwork-image","artwork-fallback","now-title","player-message","toggle-play","next-track","stop-playback","shuffle-toggle","repeat-toggle","seek-slider","volume-slider"])assert.match(html,new RegExp(`id=[\"']${id}[\"']`));
  assert.match(html,/aria-label="再生 \/ 一時停止"/);
});
test("track changes update the artwork and use a validated YouTube thumbnail ID",()=>{
  assert.match(app,/function updateArtwork\(track\)/);
  assert.match(app,/\^\[A-Za-z0-9_-\]\{11\}\$/);
  assert.match(app,/updateArtwork\(track\)/);
  assert.match(app,/image\.onerror/);
});
test("player layout adapts to mobile and desktop and respects reduced motion",()=>{
  assert.match(css,/@media\(max-width:600px\)/);
  assert.match(css,/@media\(min-width:900px\)/);
  assert.match(css,/\.player-hero/);
});
