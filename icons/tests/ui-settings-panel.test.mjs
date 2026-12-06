import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
const app=await readFile(new URL('../assets/js/app.js',import.meta.url),'utf8');
test('settings page separates basic controls from advanced customization',()=>{assert.match(html,/class="settings-basic"/);assert.match(html,/class="settings-advanced"/);assert.match(html,/id="section-customizer"/);});
test('settings summary and appearance reset are wired',()=>{assert.match(html,/id="settings-summary"/);assert.match(html,/id="reset-appearance"/);assert.match(app,/updateSettingsSummary\(\)/);assert.match(app,/applyTheme\("midnight"\);applyLayout\("balanced"\)/);});
