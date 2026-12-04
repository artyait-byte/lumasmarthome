#!/usr/bin/env node
/* Files for AI agents, built from the prerendered pages.

   Runs after scripts/prerender.mjs (see package.json "build").
   1. md/<path>.md — a Markdown copy of every page in sitemap.xml. The edge
      function netlify/edge-functions/markdown.ts serves it when a request
      carries "Accept: text/markdown"; the MCP endpoint reads it too.
   2. llms.txt — site summary + every page with its description.
   3. agent-pages.json — path, title, description, kind for the MCP list tool.
   Any failure exits non-zero: Netlify keeps the previous deploy. */
import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const ctx = {}; ctx.window = ctx; vm.createContext(ctx);
vm.runInContext(readFileSync(join(ROOT, 'js/seo-data.js'), 'utf8'), ctx);
const SEO = ctx.LUMA_SEO, NAP = ctx.LUMA_GEO.nap, SITE = SEO.siteUrl;
const byPath = Object.fromEntries(Object.values(SEO.routes).map((r) => [r.path, r]));

const paths = [...readFileSync(join(ROOT, 'sitemap.xml'), 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)]
  .map(([, u]) => u.replace(SITE, '') || '/');
if (!paths.length) throw new Error('sitemap.xml has no <loc>');

const fileFor = (p) => join(ROOT, p === '/' ? 'index.html' : p.slice(1) + '.html');
const mdFor = (p) => join(ROOT, 'md', (p === '/' ? 'index' : p.slice(1)) + '.md');

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', mdash: '—', ndash: '–', middot: '·', rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', hellip: '…', times: '×' };
const ent = (t) => t.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) =>
  e[0] === '#' ? String.fromCodePoint(e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : +e.slice(1)) : (ENT[e] ?? m));
const abs = (h) => (h.startsWith('/') ? SITE + h : h);

// Small HTML → Markdown for our own prerendered markup (no nested tables etc.).
function toMarkdown(html) {
  let s = html
    .replace(/<(script|style|svg|noscript|form|video|button|select|textarea)\b[\s\S]*?<\/\1>/gi, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<img\b[^>]*>/gi, (t) => {
      const alt = (t.match(/alt="([^"]*)"/) || [])[1];
      return alt ? ` ![${alt}](${abs((t.match(/src="([^"]+)"/) || [])[1] || '')}) ` : '';
    })
    .replace(/<a\b[^>]*href="([^"#][^"]*)"[^>]*>([\s\S]*?)<\/a>/gi, (_, h, t) => {
      const txt = t.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
      return txt ? `[${txt}](${abs(h)})` : '';
    })
    .replace(/<h([1-4])\b[^>]*>([\s\S]*?)<\/h\1>/gi, (_, n, t) => `\n\n${'#'.repeat(+n)} ${t.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()}\n\n`)
    .replace(/<summary\b[^>]*>([\s\S]*?)<\/summary>/gi, (_, t) => `\n\n### ${t.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()}\n\n`)
    .replace(/<(strong|b)\b[^>]*>([\s\S]*?)<\/\1>/gi, (_, __, t) => (t.trim() ? `**${t.trim()}**` : ''))
    .replace(/<(em|i)\b[^>]*>([\s\S]*?)<\/\1>/gi, (_, __, t) => (t.trim() ? `*${t.trim()}*` : ''))
    .replace(/<li\b[^>]*>/gi, '\n- ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/?(p|div|section|ul|ol|li|details|figure|figcaption|blockquote|article|aside|header|table|tr|dl|dt|dd)\b[^>]*>/gi, '\n\n')
    .replace(/<[^>]+>/g, ' ');
  s = ent(s)
    .split('\n').map((l) => l.replace(/[ \t]+/g, ' ').trim()).join('\n')
    .replace(/\n- \n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/^(- [^\n]*)\n\n(?=- )/gm, '$1\n')
    .replace(/^(- [^\n]*)\n\n(?=- )/gm, '$1\n')
    .trim();
  return s;
}

rmSync(join(ROOT, 'md'), { recursive: true, force: true });
const pages = [];
for (const p of paths) {
  const file = fileFor(p);
  if (!existsSync(file)) throw new Error(`sitemap path ${p} has no file ${file}`);
  const html = readFileSync(file, 'utf8');
  const start = html.indexOf('<section', html.indexOf('<div id="root">'));
  const end = html.indexOf('<footer', start);
  if (start < 0 || end < 0) throw new Error(`${p}: no <section>…<footer> in the prerendered page`);
  const r = byPath[p] || {};
  const title = r.title || ent((html.match(/<title>([^<]*)<\/title>/) || [])[1] || p);
  const description = r.description || ent((html.match(/<meta name="description" content="([^"]*)"/) || [])[1] || '');
  const body = toMarkdown(html.slice(start, end));
  const md = `---\ntitle: ${JSON.stringify(title)}\ndescription: ${JSON.stringify(description)}\nurl: ${SITE}${p}\n---\n\n${body}\n\n---\n\n${NAP.name} · ${NAP.locality}, ${NAP.region} · ${NAP.telephoneDisplay} · ${NAP.email} · ${NAP.hours}\n`;
  mkdirSync(dirname(mdFor(p)), { recursive: true });
  writeFileSync(mdFor(p), md);
  pages.push({ path: p, url: SITE + p, title, description, kind: r.kind || 'page', words: body.split(/\s+/).length });
}
writeFileSync(join(ROOT, 'agent-pages.json'), JSON.stringify(pages, null, 1));

// ----- llms.txt -------------------------------------------------------------
const GROUPS = [
  ['Services', ['service']],
  ['Company', ['home', 'page', 'contact', 'brand']],
  ['Projects', ['case']],
  ['Service areas', ['areas-hub', 'city', 'city-service']],
  ['Journal', ['journal-hub', 'article']],
];
const line = (x) => `- [${x.title.replace(/ \| LUMA( Smart Home)?$/, '')}](${x.url}): ${x.description}`;
let llms = `# ${NAP.name}

> ${NAP.name} is a residential technology studio in ${NAP.locality}, Florida, serving ${NAP.area}. It designs, installs and supports Lutron and Ketra lighting control, motorized shades, home theaters, whole-home audio, security cameras, Wi-Fi networks and permanent outdoor lighting. Not affiliated with luma.com, Luma AI or Snap One Luma cameras.

Contact: ${NAP.telephoneDisplay} · ${NAP.email} · ${NAP.hours} (Eastern). Consultations and quotes: ${SITE}/contact

Every page is also available as Markdown: send \`Accept: text/markdown\`. MCP server: ${SITE}/mcp (read-only: pages, services, service areas, contact).
`;
const used = new Set();
for (const [name, kinds] of GROUPS) {
  const xs = pages.filter((x) => kinds.includes(x.kind));
  xs.forEach((x) => used.add(x.path));
  if (xs.length) llms += `\n## ${name}\n\n${xs.map(line).join('\n')}\n`;
}
const rest = pages.filter((x) => !used.has(x.path));
if (rest.length) llms += `\n## Optional\n\n${rest.map(line).join('\n')}\n`;
writeFileSync(join(ROOT, 'llms.txt'), llms);
console.log(`[ok] llms.txt + ${pages.length} Markdown pages in md/`);
