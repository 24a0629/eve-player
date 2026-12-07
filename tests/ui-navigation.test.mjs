import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
const css=readFileSync(new URL("../assets/css/base.css",import.meta.url),"utf8");
test("primary navigation exposes all five main destinations",()=>{for(const id of ["player","library","collection","history","preferences"])assert.match(html,new RegExp(`href="#${id}"`));});
test("navigation targets have matching anchors",()=>{for(const id of ["player","library","collection","history","preferences"])assert.match(html,new RegExp(`id="${id}"`));});
test("navigation supports sticky mobile and reduced-motion behavior",()=>{assert.match(css,/position:sticky/);assert.match(css,/overflow-x:auto/);assert.match(css,/prefers-reduced-motion:reduce/);});


test("collection screen exposes favorite reuse actions",()=>{
  assert.match(html,/id="favorites-add-queue"/);
  assert.match(html,/id="favorites-create-playlist"/);
});
