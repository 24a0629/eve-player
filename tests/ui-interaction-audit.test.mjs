import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root=process.cwd();
const read=file=>fs.readFileSync(path.join(root,file),'utf8');

test('all app ID selectors resolve to an HTML ID and the Foundation 35 trace is present',()=>{
  const html=read('index.html');
  const app=read('assets/js/app.js');
  const ids=new Set([...html.matchAll(/\bid="([^"]+)"/g)].map(match=>match[1]));
  const selectors=new Set([...app.matchAll(/\$\("#([^" ]+)"\)/g)].map(match=>match[1]));
  const missing=[...selectors].filter(id=>!ids.has(id));
  assert.deepEqual(missing,[]);
  assert.equal(ids.size,67);
  assert.equal(selectors.size,61);
  const trace=read('docs/UI_INTERACTION_TRACE.md');
  for(const token of ['UI-01','UI-02','UI-03','UI-04','UI-05','UI-06','UI-07','UI-08','UI-09','Phase 0 remains OPEN']) assert.ok(trace.includes(token),`missing trace token: ${token}`);
});

test('dynamic library and layout controls retain explicit callback wiring',()=>{
  const library=read('assets/js/ui/library-ui.js');
  const layout=read('assets/js/ui/layout-customizer.js');
  for(const token of ['onSelect','onPlay','onDetails','onAdd','onFavorite','onPlaylist','onRemove','onMove']) assert.ok(library.includes(token));
  for(const token of ['addEventListener("change"','addEventListener("click"','onChange(config)']) assert.ok(layout.includes(token));
  assert.doesNotMatch(library,/\.innerHTML\s*=/);
  assert.doesNotMatch(layout,/\.innerHTML\s*=/);
});

test('volume initialization and provider error paths remain explicitly documented for later work',()=>{
  const app=read('assets/js/app.js');
  const playback=read('assets/js/playback/playback-manager.js');
  const youtube=read('assets/js/providers/youtube.js');
  assert.match(app,/playback\.setVolume\(initialPreferences\.playback\.volume\)/);
  assert.match(playback,/setVolume\(v\)\{this\.currentProvider\?\.setVolume/);
  assert.match(youtube,/onError:e=>this\.onError/);
  assert.ok(read('docs/UI_INTERACTION_TRACE.md').includes('volume-before-first-play'));
});
