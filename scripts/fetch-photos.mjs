import fs from 'node:fs/promises';
import path from 'node:path';
import { CRUISE_DAYS } from '../src/data/cruiseDays.js';

const OUT_DIR = path.resolve('public/images/stops');
await fs.mkdir(OUT_DIR, { recursive: true });

const USER_AGENT = 'MSCSinfoniaCruiseGuide/2.0 (personal offline travel guide)';

async function fetchImageBytes(url) {
  const res = await fetch(url, {
    headers: { 'User-Agent': USER_AGENT },
    redirect: 'follow'
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  const ct = res.headers.get('content-type') || '';
  if (!ct.startsWith('image/')) throw new Error(`Non-image content-type ${ct}`);
  return Buffer.from(await res.arrayBuffer());
}

async function searchWikiImage(query) {
  const q = encodeURIComponent(query);
  const url = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrlimit=8&gsrsearch=${q}&prop=imageinfo&iiprop=url|mime&iiurlwidth=800&format=json`;
  const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT } });
  if (!res.ok) return null;
  const data = await res.json();
  const pages = data?.query?.pages ? Object.values(data.query.pages) : [];
  const badWords = /map|logo|icon|flag|coat|plan|diagram|stamp|locator|blason|escudo|signature/i;

  for (const p of pages) {
    const title = p.title || '';
    const info = p.imageinfo && p.imageinfo[0];
    if (!info) continue;
    const mime = info.mime || '';
    if (mime !== 'image/jpeg' && mime !== 'image/png') continue;
    if (badWords.test(title)) continue;
    return info.thumburl || info.url;
  }
  return null;
}

const allStops = CRUISE_DAYS.filter((d) => d.isPort).flatMap((d) => d.stops);
let ok = 0;
let failed = 0;

for (const stop of allStops) {
  const outPath = path.join(OUT_DIR, `${stop.id}.jpg`);
  try {
    // Skip if already downloaded and non-empty
    const stat = await fs.stat(outPath).catch(() => null);
    if (stat && stat.size > 5000) {
      console.log(`✓ [cached] ${stop.id}.jpg (${Math.round(stat.size / 1024)} KB)`);
      ok++;
      continue;
    }

    let bytes = null;
    try {
      bytes = await fetchImageBytes(stop.fallbackImg);
    } catch {
      const altUrl = await searchWikiImage(stop.wikiSearch || stop.name);
      if (altUrl) {
        bytes = await fetchImageBytes(altUrl);
      }
    }

    if (bytes && bytes.length > 2000) {
      await fs.writeFile(outPath, bytes);
      console.log(`✓ [saved]  ${stop.id}.jpg (${Math.round(bytes.length / 1024)} KB)`);
      ok++;
    } else {
      throw new Error('Empty or unavailable image');
    }
  } catch (err) {
    console.warn(`✗ [failed] ${stop.id}: ${err.message}`);
    failed++;
  }
  // Polite delay to avoid Wikimedia rate limiting
  await new Promise((r) => setTimeout(r, 250));
}

console.log(`\nPhoto fetch complete: ${ok} saved, ${failed} failed.`);
