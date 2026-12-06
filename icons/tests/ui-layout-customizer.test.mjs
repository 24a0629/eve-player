import test from "node:test";
import assert from "node:assert/strict";
import {normalizeSectionLayout} from "../assets/js/ui/layout-customizer.js";
test("default layout contains every known section in stable order",()=>{const v=normalizeSectionLayout();assert.deepEqual(v.order,["library-queue","collection","history","preferences","migration"]);assert.deepEqual(v.visible,v.order);});
test("normalization removes unknown and duplicate ids and appends omitted sections",()=>{const v=normalizeSectionLayout({visible:["history","history","unknown"],order:["migration","library-queue","migration"]});assert.deepEqual(v.visible,["history"]);assert.deepEqual(v.order,["migration","library-queue","collection","history","preferences"]);});
test("empty or malformed values restore defaults",()=>{const v=normalizeSectionLayout({visible:"all",order:42});assert.equal(v.visible.length,5);assert.equal(v.order[0],"library-queue");});
