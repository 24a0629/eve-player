import test from "node:test";import assert from "node:assert/strict";
import {PlaybackManager} from "../assets/js/playback/playback-manager.js";
const tracks=[{id:"a",provider:"mock"},{id:"b",provider:"mock"},{id:"c",provider:"mock"}];
function manager(){return new PlaybackManager({providers:{get(){return {ready:true,on(){return()=>{}},async loadTrack(){},async play(){},async pause(){},async stop(){}}}},random:()=>0});}
test("manual queue has priority",()=>{const p=manager();p.setLibrary(tracks);p.enqueue(tracks[2]);assert.equal(p.selectNext().id,"c");});
test("repeat one repeats current only after queue",()=>{const p=manager();p.setLibrary(tracks);p.current=tracks[0];p.setRepeat("one");assert.equal(p.selectNext().id,"a");p.enqueue(tracks[1]);assert.equal(p.selectNext().id,"b");});
test("queue reorder and remove are deterministic",()=>{const p=manager();p.enqueueMany(tracks);assert.equal(p.moveQueue(0,2),true);assert.deepEqual(p.queue.map(x=>x.id),["b","c","a"]);assert.equal(p.removeFromQueue(1),true);assert.deepEqual(p.queue.map(x=>x.id),["b","a"]);});
test("repeat off ends at final track",()=>{const p=manager();p.setLibrary(tracks);p.current=tracks[2];assert.equal(p.selectNext(),null);});
test("invalid repeat mode rejected",()=>{const p=manager();assert.throws(()=>p.setRepeat("sometimes"));});
