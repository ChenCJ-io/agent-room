#!/usr/bin/env node
/**
 * The "Who uses Agent Room" wall: logos of teams that run Agent Room, shown in README.md, README.zh-CN.md and on the
 * landing page. One source of truth: apps/web/public/users/users.json plus the logo files next to it.
 *
 *   node scripts/users-wall.mjs add --body <issue body file> --issue <number>   add a logo from an "Add your logo" issue
 *   node scripts/users-wall.mjs render                                         rewrite the README sections from users.json
 *
 * `add` runs in .github/workflows/users-wall.yml once a maintainer labels the issue `logo-approved`. It only downloads
 * from GitHub's own attachment hosts, checks the file really is a small PNG, JPEG, WebP or a script-free SVG, and
 * writes nothing when any check fails. It prints { name, file } as JSON.
 */
import { readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIR = join(ROOT, 'apps', 'web', 'public', 'users');
const LIST = join(DIR, 'users.json');
const MAX_BYTES = 512 * 1024;
const ATTACHMENT_HOSTS = ['github.com', 'user-images.githubusercontent.com', 'private-user-images.githubusercontent.com'];
const ADD_URL = 'https://github.com/robinAKL/agent-room/issues/new?template=add-your-logo.yml';

/** The answers of a GitHub issue form ("### Heading\n\nanswer"), keyed by heading. Pure. */
export function formAnswers(body) {
  const answers = {};
  const parts = String(body ?? '').replace(/\r\n/g, '\n').split(/^### +/m).slice(1);
  for (const part of parts) {
    const newline = part.indexOf('\n');
    const heading = (newline < 0 ? part : part.slice(0, newline)).trim();
    const value = newline < 0 ? '' : part.slice(newline + 1).trim();
    answers[heading] = value === '_No response_' ? '' : value;
  }
  return answers;
}

/** The first image URL in a form answer (Markdown image, <img src> or a bare link) on a GitHub attachment host. */
export function attachmentUrl(text) {
  const candidates = [...String(text ?? '').matchAll(/https:\/\/[^\s)"'<>]+/g)].map((m) => m[0]);
  for (const raw of candidates) {
    let url;
    try { url = new URL(raw); } catch { continue; }
    if (!ATTACHMENT_HOSTS.includes(url.hostname)) continue;
    if (url.hostname === 'github.com' && !url.pathname.startsWith('/user-attachments/')) continue;
    return url.href;
  }
  return null;
}

/** "png" | "jpg" | "webp" | "svg" from the file's own bytes, or null. A risky SVG is null. Pure. */
export function imageKind(bytes) {
  const b = Buffer.from(bytes);
  if (b.length >= 8 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'jpg';
  if (b.length >= 12 && b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP') return 'webp';
  const text = b.toString('utf8').replace(/^\uFEFF/, '').trimStart();
  if (/^(<\?xml[^>]*>\s*)?(<!--[\s\S]*?-->\s*)*<svg[\s>]/i.test(text)) {
    // Shown with <img>, an SVG cannot run code, but it is also served as a file from the repository and the site.
    if (/<script|<foreignObject|\son[a-z]+\s*=|javascript:|<!ENTITY|(?:xlink:)?href\s*=\s*["'](?!#)/i.test(text)) return null;
    return 'svg';
  }
  return null;
}

/** "acme-inc" from "Acme, Inc." Pure. */
export function slugOf(name) {
  return String(name).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
}

/** A checked entry from the form, or throws with a message the issue author can act on. Pure. */
export function entryFrom(answers, issue) {
  const name = String(answers['Organization or project name'] ?? '').replace(/\s+/g, ' ').trim();
  if (!name || name.length > 60) throw new Error('The name is missing or longer than 60 characters.');
  let site;
  try { site = new URL(String(answers['Website'] ?? '').trim()); } catch { site = null; }
  if (!site || site.protocol !== 'https:' || site.username || site.password) throw new Error('The website must be an https:// address.');
  const logo = attachmentUrl(answers['Logo']);
  if (!logo) throw new Error('No logo image was found. Drag the image file into the Logo field so GitHub uploads it.');
  const slug = slugOf(name) || `team-${issue}`;
  return { name, url: site.href, logo, slug, issue: Number(issue) || undefined };
}

const escapeHtml = (value) => String(value).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** The README block for these users. Pure. */
export function renderBlock(users, lang = 'en') {
  if (!users.length) {
    return lang === 'zh'
      ? `<p align="center">还没有 logo——<a href="${ADD_URL}">成为第一个</a>！</p>`
      : `<p align="center">No logos yet — <a href="${ADD_URL}">be the first</a>!</p>`;
  }
  const logos = users.map((user) => `<a href="${escapeHtml(user.url)}" title="${escapeHtml(user.name)}"><img src="apps/web/public/users/${escapeHtml(user.file)}" alt="${escapeHtml(user.name)}" height="44"></a>`);
  return `<p align="center">\n${logos.join('&nbsp;&nbsp;&nbsp;\n')}\n</p>`;
}

/** The text with the part between the USERS markers replaced. Throws when the markers are missing. Pure. */
export function replaceBlock(text, block) {
  const pattern = /(<!-- USERS:START -->)[\s\S]*?(<!-- USERS:END -->)/;
  if (!pattern.test(text)) throw new Error('USERS markers not found');
  return text.replace(pattern, `$1\n${block}\n$2`);
}

async function readUsers() {
  return JSON.parse(await readFile(LIST, 'utf8'));
}

export async function render(users) {
  for (const [file, lang] of [['README.md', 'en'], ['README.zh-CN.md', 'zh']]) {
    const path = join(ROOT, file);
    await writeFile(path, replaceBlock(await readFile(path, 'utf8'), renderBlock(users, lang)));
  }
}

async function download(url, fetchImpl = fetch) {
  const res = await fetchImpl(url, { redirect: 'follow', headers: { 'user-agent': 'agent-room-users-wall' } });
  if (!res.ok) throw new Error(`The logo could not be downloaded (HTTP ${res.status}).`);
  const length = Number(res.headers.get('content-length') ?? 0);
  if (length > MAX_BYTES) throw new Error('The logo is larger than 500 KB.');
  const bytes = Buffer.from(await res.arrayBuffer());
  if (bytes.length > MAX_BYTES) throw new Error('The logo is larger than 500 KB.');
  return bytes;
}

export async function add({ body, issue, fetchImpl = fetch }) {
  const entry = entryFrom(formAnswers(body), issue);
  const users = await readUsers();
  if (users.some((user) => user.slug === entry.slug)) throw new Error(`${entry.name} is already on the wall.`);
  const bytes = await download(entry.logo, fetchImpl);
  const kind = imageKind(bytes);
  if (!kind) throw new Error('The logo must be a PNG, JPEG, WebP or SVG image (an SVG without scripts or links).');
  const file = `${entry.slug}.${kind}`;
  await writeFile(join(DIR, file), bytes);
  const next = [...users, { name: entry.name, url: entry.url, file, slug: entry.slug, ...(entry.issue ? { issue: entry.issue } : {}) }];
  await writeFile(LIST, JSON.stringify(next, null, 2) + '\n');
  await render(next);
  return { name: entry.name, file };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const [command, ...rest] = process.argv.slice(2);
  const flag = (name) => { const at = rest.indexOf(`--${name}`); return at >= 0 ? rest[at + 1] : undefined; };
  try {
    if (command === 'add') {
      const result = await add({ body: await readFile(flag('body'), 'utf8'), issue: flag('issue') });
      process.stdout.write(JSON.stringify(result) + '\n');
    } else if (command === 'render') {
      await render(await readUsers());
    } else {
      throw new Error('usage: users-wall.mjs add --body <file> --issue <n> | render');
    }
  } catch (error) {
    process.stderr.write(error.message + '\n');
    process.exitCode = 1;
  }
}
