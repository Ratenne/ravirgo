import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const target = resolve('public/pickttoup');
const source = process.argv[2] ? resolve(process.argv[2]) : target;
const allowLocal = process.argv.includes('--local');
const checkOnly = source === target;
if (!existsSync(join(source, "build-info.json"))) throw Error("Integrate a verified Pickttoup artifact before building (see docs/pickttoup.md)");
const manifest = JSON.parse(readFileSync(join(source, 'build-info.json'), 'utf8'));
if (!/^[a-f0-9]{40}$/.test(manifest.commit)) throw Error('Invalid Pickttoup source commit');
if (!manifest.dataBaseUrl && ((!allowLocal && !checkOnly) || process.env.CF_PAGES === "1")) throw Error('Production data URL missing');
let dataOrigin = '';
if (manifest.dataBaseUrl) {
  const url = new URL(manifest.dataBaseUrl);
  if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash) throw Error('Invalid data URL');
  dataOrigin = url.origin;
}
const files = new Set();
function walk(dir = '') {
  for (const item of readdirSync(join(source, dir), { withFileTypes: true })) {
    const rel = dir ? `${dir}/${item.name}` : item.name;
    if (item.isDirectory()) walk(rel);
    else if (item.isFile() && rel === 'build-info.json') continue;
    else if (item.isFile() && /^(index\.html|icon\.webp|assets\/[\w@.-]+\.(js|css|webp)|data\/(manifest\.json|[\w-]+\/(draws|stats|candidates)\.json))$/.test(rel)) files.add(rel);
    else throw Error(`Unexpected Pickttoup asset ${rel}`);
  }
}
walk();
if (files.size !== Object.keys(manifest.files).length || !files.has('index.html') || !files.has('data/manifest.json') || !files.has('icon.webp')) throw Error('Incomplete Pickttoup artifact');
for (const rel of files) {
  const sha = createHash('sha256').update(readFileSync(join(source, rel))).digest('hex');
  if (sha !== manifest.files[rel]) throw Error(`Pickttoup artifact hash mismatch: ${rel}`);
}
const html = readFileSync(join(source, 'index.html'), 'utf8');
if (!html.includes('https://ravirgo.com/pickttoup/') || !html.includes('/pickttoup/assets/')) throw Error('Incorrect Pickttoup site base');
if (process.env.EXPECTED_PICKTTOUP_SHA && manifest.commit !== process.env.EXPECTED_PICKTTOUP_SHA) throw Error('Unexpected Pickttoup commit');
if (process.env.EXPECTED_PICKTTOUP_RUN_ID && manifest.workflowRunId !== process.env.EXPECTED_PICKTTOUP_RUN_ID) throw Error('Unexpected Pickttoup workflow run');
if (process.env.EXPECTED_PICKTTOUP_RUN_ATTEMPT && manifest.workflowRunAttempt !== process.env.EXPECTED_PICKTTOUP_RUN_ATTEMPT) throw Error('Unexpected Pickttoup workflow attempt');
const headersPath = 'public/_headers';
const begin = '# Pickttoup generated headers';
const end = '# End Pickttoup generated headers';
const block = `${begin}\n/pickttoup/*\n  Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'${dataOrigin ? ' '+dataOrigin : ''}; worker-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'\n/pickttoup/assets/*\n  Cache-Control: public, max-age=31536000, immutable\n/pickttoup/index.html\n  Cache-Control: no-cache\n/pickttoup/\n  Cache-Control: no-cache\n${end}\n`;
if (checkOnly && !readFileSync(headersPath,'utf8').includes(block.trimEnd())) throw Error('Pickttoup response headers are inconsistent with the artifact');
if (!checkOnly) {
  const staging = target + '.incoming';
  const backup = target + '.previous';
  if (existsSync(staging) || existsSync(backup)) throw Error('Clean up previous staged integration before retry');
  mkdirSync(staging, { recursive: true });
  cpSync(source, staging, { recursive: true });
  if (existsSync(target)) renameSync(target, backup);
  try { renameSync(staging, target); } catch (err) { if (existsSync(backup)) renameSync(backup, target); throw err; }
  // The backup contains only the previous generated bundle; remove after replacement.
  if (existsSync(backup)) rmSync(backup, { recursive: true });
  let headers = readFileSync(headersPath, 'utf8');
  if (headers.includes(begin)) {
    const start = headers.indexOf(begin);
    const finish = headers.indexOf(end, start);
    headers = headers.slice(0,start) + (finish<0 ? '' : headers.slice(finish+end.length));
  }
  writeFileSync(headersPath, `${headers.trimEnd()}\n\n${block}`);
}
console.log(`Verified Pickttoup ${manifest.commit} (${files.size} files; ${manifest.dataBaseUrl || 'local data only'})`);
