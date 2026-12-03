export function makeArchFallbackSvg(label) {
  const safe = encodeURIComponent((label || 'Mediterranean').slice(0, 26));
  return `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="600" height="360" viewBox="0 0 600 360"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%25" stop-color="%230f2a44"/><stop offset="100%25" stop-color="%232b5075"/></linearGradient></defs><rect width="600" height="360" fill="url(%23g)"/><path d="M0 290 Q150 250 300 285 T600 275 L600 360 L0 360 Z" fill="%23d95d39" opacity="0.28"/><text x="50%25" y="50%25" fill="%23ffffff" font-family="Georgia,serif" font-size="22" text-anchor="middle" opacity="0.92">${safe}</text></svg>`;
}

export function handleImgError(imgEl) {
  if (!imgEl) return;
  const fallback = imgEl.dataset.fallback;
  if (fallback && imgEl.dataset.triedFallback !== '1') {
    imgEl.dataset.triedFallback = '1';
    imgEl.src = fallback;
    return;
  }
  if (imgEl.dataset.fallbackApplied === '1') return;
  imgEl.dataset.fallbackApplied = '1';
  imgEl.src = makeArchFallbackSvg(imgEl.alt || 'Mediterranean');
}

export const wikiPhotoCache = {};
const wikiFetchInFlight = {};

export function getPrimaryStopPhoto(stop) {
  const cached = wikiPhotoCache[stop.id];
  if (cached && cached.length > 0) return cached[0];
  return stop.localImg || stop.fallbackImg;
}

export function getInitialPhotosForStop(stop) {
  if (wikiPhotoCache[stop.id]) return wikiPhotoCache[stop.id];
  return [stop.localImg || stop.fallbackImg];
}

export async function fetchWikiPhotosForStop(stop) {
  if (wikiPhotoCache[stop.id]) return wikiPhotoCache[stop.id];
  if (wikiFetchInFlight[stop.id]) return wikiFetchInFlight[stop.id];

  // If offline, immediately return the locally bundled photo
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    wikiPhotoCache[stop.id] = [stop.localImg || stop.fallbackImg];
    return wikiPhotoCache[stop.id];
  }

  const promise = (async () => {
    const baseList = stop.localImg ? [stop.localImg] : [];
    try {
      const q = encodeURIComponent(stop.wikiSearch || stop.name);
      const url = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrlimit=8&gsrsearch=${q}&prop=imageinfo&iiprop=url|mime&iiurlwidth=800&format=json&origin=*`;
      const res = await fetch(url);
      if (!res.ok) throw new Error('Wiki API error');
      const data = await res.json();
      const pages = data?.query?.pages ? Object.values(data.query.pages) : [];
      const badWords = /map|logo|icon|flag|coat|plan|diagram|stamp|locator|blason|escudo|signature/i;

      const urls = [...baseList];
      for (const p of pages) {
        const title = p.title || '';
        const info = p.imageinfo && p.imageinfo[0];
        if (!info) continue;
        const mime = info.mime || '';
        if (mime !== 'image/jpeg' && mime !== 'image/png') continue;
        if (badWords.test(title)) continue;
        const imgUrl = info.thumburl || info.url;
        if (imgUrl && !urls.includes(imgUrl)) urls.push(imgUrl);
        if (urls.length >= 6) break;
      }

      const finalList = urls.length > 0 ? urls : [stop.fallbackImg];
      wikiPhotoCache[stop.id] = finalList;
      return finalList;
    } catch {
      wikiPhotoCache[stop.id] = baseList.length ? baseList : [stop.fallbackImg];
      return wikiPhotoCache[stop.id];
    } finally {
      delete wikiFetchInFlight[stop.id];
    }
  })();

  wikiFetchInFlight[stop.id] = promise;
  return promise;
}
