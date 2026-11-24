// Prints the use_figma script for the given carousel codes, e.g.:
//   node build-figma-call.js C02 C03 C04 > call.js
// With no args, prints every carousel not marked `built`.
const fs = require('fs');
const path = require('path');
const all = require('./carousels.data.js');
const want = process.argv.slice(2);
const data = all.filter(d => (want.length ? want.includes(d.code) : !d.built));
const body = fs.readFileSync(path.join(__dirname, 'figma-builder.template.js'), 'utf8');
const code = `const DATA = ${JSON.stringify(data)};\n${body}`;
process.stdout.write(code);
process.stderr.write(`${data.map(d => d.code).join(', ')} — ${code.length} chars\n`);
