// Serveur local ComebackMH (port 2013) — 100 % autonome, mode --autofetch optionnel pour le reverse engineering
// Usage: node server.mjs [--autofetch]
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import zlib from 'node:zlib';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';

const brotliCompress = promisify(zlib.brotliCompress);
const gzipCompress = promisify(zlib.gzip);
let fetchFromWaybackFn = null;

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const SITE_DIR = path.join(ROOT, 'site');
const MISSING_LOG = path.join(ROOT, 'missing.log');
const PORT = Number(process.env.PORT || 2013);
const AUTOFETCH = process.argv.includes('--autofetch');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.htm': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.swf': 'application/x-shockwave-flash',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.svg': 'image/svg+xml',
  '.mp3': 'audio/mpeg',
  '.mp4': 'video/mp4',
  '.flv': 'video/x-flv',
  '.wasm': 'application/wasm',
  '.txt': 'text/plain; charset=utf-8',
};

const knownMissing = new Set();

async function fileExists(p) {
  try {
    const st = await fs.stat(p);
    return st.isFile();
  } catch {
    return false;
  }
}

function safeSitePath(urlPath) {
  const rel = decodeURIComponent(urlPath).replace(/^\/+/, '');
  const full = path.resolve(SITE_DIR, rel);
  if (!full.startsWith(SITE_DIR)) return null;
  return full;
}

async function logMissing(urlPath) {
  if (knownMissing.has(urlPath)) return;
  knownMissing.add(urlPath);
  console.log(`[404] ${urlPath}`);
  await fs.appendFile(MISSING_LOG, `${urlPath}\n`).catch(() => {});
}

const COMPRESSIBLE_EXT = new Set(['.html', '.htm', '.css', '.js', '.json', '.xml', '.svg', '.wasm', '.txt']);
// Cache mémoire borné (max 40 entrées) pour les réponses compressées chaudes (ex: ruffle/*.wasm, CSS, JS)
const compressedCache = new Map();
const MAX_COMPRESSED_CACHE = 40;

function cacheSet(key, buf) {
  if (compressedCache.size >= MAX_COMPRESSED_CACHE) {
    compressedCache.delete(compressedCache.keys().next().value);
  }
  compressedCache.set(key, buf);
}

function isLongCachePath(urlPath, ext) {
  if (ext === '.html' || ext === '.htm' || ext === '.xml' || ext === '.json' || urlPath.endsWith('/mh-interactive.js')) {
    return false;
  }
  // Les SWF générés dans assets/en-US/pages/ revalident via ETag (304 en ~2 ms) pour refléter immédiatement les recompilations
  if (urlPath.startsWith('/assets/en-US/pages/') && ext === '.swf') return false;
  return (
    urlPath.startsWith('/ruffle/') ||
    urlPath.startsWith('/games-swf/') ||
    urlPath.startsWith('/assets/') ||
    urlPath.startsWith('/sites/all/themes/')
  );
}

const VALID_ERAS = new Set(['2010', '2011', '2012', '2013', '2014', '2015']);

function parseEra(req, parsedUrl) {
  const qEra = parsedUrl.searchParams.get('era');
  if (qEra && VALID_ERAS.has(qEra)) return { era: qEra, setCookie: true };
  const cookieHeader = req.headers.cookie || '';
  const m = cookieHeader.match(/(?:^|;\s*)mh_era=([a-z0-9_-]+)/i);
  if (m && VALID_ERAS.has(m[1])) return { era: m[1], setCookie: false };
  return { era: '2013', setCookie: false };
}

async function resolveFile(urlPath, era = '2013') {
  const candidates = [urlPath];
  if (!path.extname(urlPath)) candidates.push(`${urlPath}.xml`);
  // Mix FR -> US automatique pour les assets Flash manquants en VF
  if (urlPath.startsWith('/assets/fr/')) {
    candidates.push(urlPath.replace('/assets/fr/', '/assets/en-US/'));
  }

  // 1) Priorité absolue à l'overlay d'époque (site/eras/<era>/...) si ère != 2013
  if (era && era !== '2013') {
    const eraDir = path.join(SITE_DIR, 'eras', era);
    for (const cand of candidates) {
      const rel = decodeURIComponent(cand).replace(/^\/+/, '');
      const full = path.resolve(eraDir, rel);
      if (full.startsWith(eraDir) && await fileExists(full)) {
        return { full, servedPath: cand, fromEra: era };
      }
    }
  }

  for (const cand of candidates) {
    const full = safeSitePath(cand);
    if (full && await fileExists(full)) return { full, servedPath: cand };
  }

  // Fallback pour les sous-assets racine demandés par les jeux multi-SWF (/assets/api/..., /assets/games/...)
  if (urlPath.startsWith('/assets/api/') || urlPath.startsWith('/assets/games/')) {
    const gamesRoot = path.join(SITE_DIR, 'games-swf');
    const dirs = await fs.readdir(gamesRoot, { withFileTypes: true }).catch(() => []);
    for (const d of dirs) {
      if (!d.isDirectory()) continue;
      const cand = path.join(gamesRoot, d.name, urlPath.slice(1));
      if (await fileExists(cand)) return { full: cand, servedPath: urlPath };
    }
  }

  // Miniatures officielles réelles issues de nos bundles Archive.org (quand /files/* est absent de Wayback)
  const GAME_THUMBS = {
    '/files/mh_promo_image.jpg': 'games-swf/photoshoot/00_A_thumb.jpg',
    '/files/sweet_1.jpg': 'games-swf/catacombs/00_A_thumb.jpg',
    '/files/135x85_trick-or-trance.jpg': 'games-swf/catacombs/00_B_thumb.jpg',
    '/files/driversdread.png': 'games-swf/drivers-dread/00_A_thumb.jpg',
    '/files/GhoulJuice_Thumbnail_0.jpg': 'games-swf/ghoul-juice/00_A_thumb.jpg',
    '/files/game_casketball-Queen135x85_g.jpg': 'games-swf/casketball-queen/00_A_thumb.jpg',
    '/files/promo_monsterFreakout_3.jpg': 'games-swf/monster-freakout/00_A_thumb.jpg',
  };
  if (GAME_THUMBS[urlPath]) {
    const thumbFull = path.join(SITE_DIR, GAME_THUMBS[urlPath]);
    if (await fileExists(thumbFull)) return { full: thumbFull, servedPath: urlPath };
  }

  // Fallback malin pour les doublons Drupal /files/icon_twitter_<perso>_*.png
  const avatarMatch = urlPath.match(/^\/files\/icon_twitter_([a-z]+).*\.png$/i);
  if (avatarMatch) {
    const prefix = `icon_twitter_${avatarMatch[1].toLowerCase()}`;
    const filesDir = path.join(SITE_DIR, 'files');
    const entries = await fs.readdir(filesDir).catch(() => []);
    const hit = entries.find((f) => f.toLowerCase().startsWith(prefix) && f.endsWith('.png'));
    if (hit) return { full: path.join(filesDir, hit), servedPath: `/files/${hit}` };
  }

  if (AUTOFETCH && !knownMissing.has(urlPath)) {
    if (!fetchFromWaybackFn) {
      ({ fetchFromWayback: fetchFromWaybackFn } = await import('./tools/archive/fetch-wayback.mjs'));
    }
    for (const cand of candidates) {
      const r = await fetchFromWaybackFn(cand);
      if (r?.status === 'downloaded' || r?.status === 'cached') {
        console.log(`[AUTOFETCH OK] ${urlPath} -> ${cand}`);
        return { full: r.dest, servedPath: cand };
      }
    }
  }
  return null;
}

const server = http.createServer(async (req, res) => {
  const parsed = new URL(req.url, `http://localhost:${PORT}`);
  let urlPath = parsed.pathname;
  const { era, setCookie } = parseEra(req, parsed);
  const extraHeaders = setCookie ? { 'Set-Cookie': `mh_era=${era}; Path=/; SameSite=Lax` } : {};

  // Mocks des endpoints Mattel morts
  if (urlPath === '/sites/all/modules/custom/monsterhigh_intl_redirect_js/intl-redir.php') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end('{"cc":"FR"}');
    return;
  }
  if (urlPath === '/scream_deck/xml') {
    res.writeHead(200, { 'Content-Type': 'application/xml; charset=utf-8' });
    res.end('<?xml version="1.0" encoding="UTF-8"?><screamDeck><status>ok</status><msg>Welcome to the iCoffin.</msg></screamDeck>');
    return;
  }
  if (urlPath === '/promo/xml') {
    res.writeHead(200, { 'Content-Type': 'application/xml; charset=utf-8' });
    res.end('<?xml version="1.0" encoding="UTF-8"?><promos><promo id="1" title="Monster High Fright Song" image="/files/promo_1.jpg" link="/home"/><promo id="2" title="We Are Monster High" image="/files/promo_2.jpg" link="/home"/><promo id="3" title="School Spirit Meter" image="/files/promo_3.jpg" link="/athletics"/><promo id="4" title="Digital Fearbook" image="/files/promo_4.jpg" link="/fearbook"/></promos>');
    return;
  }
  if (urlPath === '/user/update/resource' || urlPath === '/scream_deck/reply' || urlPath === '/polls/xml/update') {
    res.writeHead(200, { 'Content-Type': 'application/xml; charset=utf-8' });
    res.end('<?xml version="1.0" encoding="UTF-8"?><response><status>ok</status></response>');
    return;
  }
  if (urlPath === '/mattel_cda/xml/177/feed.xml') {
    const foundFeed = await resolveFile(urlPath);
    if (!foundFeed) {
      res.writeHead(200, { 'Content-Type': 'application/xml; charset=utf-8' });
      res.end('<?xml version="1.0" encoding="UTF-8"?><feed></feed>');
      return;
    }
  }
  if (urlPath === '/boost-gzip-cookie-test.html' || urlPath === '/crossdomain.xml') {
    res.writeHead(200, { 'Content-Type': urlPath.endsWith('.xml') ? 'application/xml' : 'text/html' });
    res.end(urlPath.endsWith('.xml')
      ? '<?xml version="1.0"?><cross-domain-policy><allow-access-from domain="*" /></cross-domain-policy>'
      : '');
    return;
  }

  // Routes de navigation interne Flash (site_nav.swf appelle /home, /bios, /games, /fearbook, etc.)
  const FLASH_ROUTES = new Set([
    '/', '/home', '/bios', '/students', '/explore', '/lounge', '/registration',
    '/academics', '/athletics', '/arts', '/fearbook', '/games', '/calendar',
    '/sweet1600', '/codeentry', '/videos', '/teen_scream', '/teen_scream_volume2',
  ]);
  // Routes des vrais mini-jeux SWF officiels (cliqués depuis /games ou /home)
  if (/^\/games\/[a-z0-9_-]+$/i.test(urlPath) || urlPath === '/catacombs' || urlPath === '/catacombs/' || urlPath === '/node/5445' || urlPath === '/dawn-of-dance-game') {
    urlPath = '/play-game.html';
  } else if (FLASH_ROUTES.has(urlPath) || /^\/bios(?:\/|_)[a-z0-9_]+$/i.test(urlPath)) {
    urlPath = '/index.html';
  }

  const found = await resolveFile(urlPath, era);
  if (!found) {
    await logMissing(urlPath);
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8', ...extraHeaders });
    res.end(`Not found: ${urlPath}`);
    return;
  }

  const ext = path.extname(found.full).toLowerCase();
  const contentType = MIME[ext] || (urlPath.endsWith('/xml') || urlPath.includes('/xml/') ? 'application/xml; charset=utf-8' : 'application/octet-stream');
  const st = await fs.stat(found.full);
  const etag = `W/"${st.size.toString(16)}-${Math.trunc(st.mtimeMs).toString(16)}"`;
  const cacheControl = isLongCachePath(urlPath, ext) ? 'public, max-age=86400' : 'no-cache';

  if (req.headers['if-none-match'] === etag) {
    res.writeHead(304, {
      'ETag': etag,
      'Cache-Control': cacheControl,
      'Access-Control-Allow-Origin': '*',
      ...extraHeaders,
    });
    res.end();
    return;
  }

  const acceptEnc = String(req.headers['accept-encoding'] || '');
  const canCompress = st.size >= 1024 && (COMPRESSIBLE_EXT.has(ext) || contentType.startsWith('application/xml'));
  let enc = null;
  if (canCompress) {
    if (acceptEnc.includes('br')) enc = 'br';
    else if (acceptEnc.includes('gzip')) enc = 'gzip';
  }

  let body;
  if (enc) {
    const cacheKey = `${etag}:${enc}`;
    body = compressedCache.get(cacheKey);
    if (!body) {
      const raw = await fs.readFile(found.full);
      body = enc === 'br'
        ? await brotliCompress(raw, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 4 } })
        : await gzipCompress(raw, { level: 6 });
      cacheSet(cacheKey, body);
    }
  } else {
    body = await fs.readFile(found.full);
  }

  const headers = {
    'Content-Type': contentType,
    'Content-Length': body.length,
    'ETag': etag,
    'Cache-Control': cacheControl,
    'Access-Control-Allow-Origin': '*',
    ...extraHeaders,
  };
  if (enc) {
    headers['Content-Encoding'] = enc;
    headers['Vary'] = 'Accept-Encoding';
  }
  res.writeHead(200, headers);
  res.end(req.method === 'HEAD' ? undefined : body);
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Monster High 2013 (ComebackMH) -> http://localhost:${PORT}/`);
  if (AUTOFETCH) console.log('Mode --autofetch actif : les assets manquants seront aspirés depuis Wayback et mis en cache dans site/.');
});
