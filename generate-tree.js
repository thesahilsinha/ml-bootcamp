// Scans this repo for .html files and writes tree.json.
// Runs automatically on every Vercel deploy (see vercel.json). No dependencies.
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const SKIP_DIRS = new Set(['node_modules', '.git', '.vercel', '.github']);
const SKIP_FILES = new Set(['index.html']); // only skipped at the repo root

function titleOf(file) {
  try {
    const head = fs.readFileSync(file, 'utf8').slice(0, 8192);
    const m = head.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    if (!m) return '';
    return m[1]
      .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"').replace(/&#39;/g, "'")
      .replace(/\s+/g, ' ').trim();
  } catch (e) { return ''; }
}

function walk(dir, rel, out) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.')) continue;
    const full = path.join(dir, entry.name);
    const relPath = rel ? rel + '/' + entry.name : entry.name;
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name)) walk(full, relPath, out);
    } else if (/\.html?$/i.test(entry.name)) {
      if (!rel && SKIP_FILES.has(entry.name)) continue;
      out.push({ path: relPath, title: titleOf(full) });
    }
  }
}

const files = [];
walk(ROOT, '', files);
files.sort((a, b) => a.path.localeCompare(b.path, undefined, { numeric: true }));

fs.writeFileSync(
  path.join(ROOT, 'tree.json'),
  JSON.stringify({ generated: new Date().toISOString(), files }, null, 2)
);
console.log('tree.json written: ' + files.length + ' HTML files found');
