// Concatena CSS + JS + shell em um único index.html autossuficiente.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
const shell = readFileSync('src/shell.html','utf8');
const css = readFileSync('src/style.css','utf8');
const parts = ['utils','data','engine','models','world','player','enemies','systems','living','ui','ui2','ui3','ui4','gamepad','main'];
let js = '';
for (const p of parts) {
  const f = `src/js/${p}.js`;
  if (existsSync(f)) js += `\n// ===== MÓDULO: ${p.toUpperCase()} =====\n` + readFileSync(f,'utf8') + '\n';
}
const out = shell.replace('/*__CSS__*/', () => css).replace('/*__JS__*/', () => js);
writeFileSync('index.html', out);
writeFileSync('test/game.mjs', js);
console.log('index.html', (out.length/1024).toFixed(1)+' KB', 'js', (js.length/1024).toFixed(1)+' KB');
