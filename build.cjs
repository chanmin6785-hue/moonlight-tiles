'use strict';
const fs = require('node:fs');
const path = require('node:path');
const read = name => fs.readFileSync(path.join(__dirname, name), 'utf8').replace(/\r\n/g, '\n');
const sections = {
  STYLE: ['src/style.css', 'src/small.css'],
  ENGINE: ['MoonlightServer/engine.js'],
  ART: ['src/art.js'],
  PARTY: ['src/party.js', 'src/network.js'],
  UI: ['src/ui.js']
};
let html = read('src/page.html');
for (const [part, files] of Object.entries(sections)) {
  const marker = '/*' + part + '*/';
  if (!html.includes(marker)) throw new Error('Missing template section ' + part);
  html = html.replace(marker, () => files.map(read).join('\n'));
}
html = html.replace('</style>', () => read('src/party.css') + '</style>');
fs.writeFileSync(path.join(__dirname, 'MoonlightTiles.html'), html);
console.log('Built MoonlightTiles.html');
