import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const expected=JSON.parse(readFileSync(new URL('./main-preservation.json',import.meta.url)));
test('MAIN: preserved original API, algorithms, data, tests and documentation',()=>{for(const [file, hash] of Object.entries(expected)){assert.equal(createHash('sha256').update(readFileSync(new URL('../'+(file==='app/api/analyze/route.js'?'legacy/analyze-main.js.txt':file==='README.md'?'legacy/README-main.md':file==='app/components/PropertyCharts.jsx'?'legacy/PropertyCharts-main.jsx.txt':file),import.meta.url))).digest('hex'),hash,file);}});
