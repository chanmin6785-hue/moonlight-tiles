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
const base = 'https://chanmin6785-hue.github.io/moonlight-tiles/';
const description = '달빛 아래 펼쳐지는 5인 타일 게임. AI와 겨루거나 한 기기에서 친구와 번갈아 플레이하세요.';
const web = html.replace('<html lang="ko">', '<html lang="ko" data-static>').replace('</head>', `
<meta name="description" content="${description}">
<meta property="og:locale" content="ko_KR">
<meta property="og:type" content="website">
<meta property="og:title" content="달빛 타일 클럽">
<meta property="og:description" content="${description}">
<meta property="og:url" content="${base}">
<meta property="og:image" content="${base}preview.png">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='8' fill='%2308192e'/%3E%3Cpath fill='%23ffdb82' d='M17 4a12 12 0 1 0 11 16C16 24 10 11 17 4M23 4l1.5 4.5L29 10l-4.5 1.5L23 16l-1.5-4.5L17 10l4.5-1.5z'/%3E%3C/svg%3E">
</head>`);
fs.mkdirSync(path.join(__dirname, 'docs'), {recursive:true});
fs.writeFileSync(path.join(__dirname, 'docs/index.html'), web);
fs.writeFileSync(path.join(__dirname, 'docs/.nojekyll'), '');
console.log('Built MoonlightTiles.html and docs/index.html');
