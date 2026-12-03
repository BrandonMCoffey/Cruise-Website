import L from 'leaflet';
import { CRUISE_DAYS } from '../data/cruiseDays.js';
import { state, saveState } from './state.js';
import { calcBearing, estimateTransit, getOrderedStopsForDay } from './scheduler.js';

export const TILE_PROVIDERS = {
  street: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
    attr: 'Tiles &copy; Esri'
  },
  light: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}',
    attr: 'Tiles &copy; Esri'
  },
  sat: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attr: 'Tiles &copy; Esri'
  }
};

let map = null;
let tileLayer = null;
let seaLayerGroup = null;
let cityDetailLayerGroup = null;
let portMarkerRefs = {};
let svgRenderer = null;

export function getMapInstance() {
  return map;
}

export function initMap() {
  const mapEl = document.getElementById('map');
  if (!mapEl) return;

  svgRenderer = L.svg({ padding: 2.0 });
  map = L.map('map', {
    zoomControl: true,
    scrollWheelZoom: true,
    renderer: svgRenderer
  }).setView([41.3851, 2.1734], 12);

  // Prevent wheel scroll from escaping map on desktop
  const mapWrapper = document.getElementById('map-wrapper');
  if (mapWrapper) {
    mapWrapper.addEventListener(
      'wheel',
      (e) => {
        if (window.innerWidth >= 1024) e.preventDefault();
      },
      { passive: false }
    );
  }

  seaLayerGroup = L.layerGroup().addTo(map);
  cityDetailLayerGroup = L.layerGroup().addTo(map);
  setTileLayer(state.tileStyle, false);

  map.on('zoomend', updateZoomVisibility);
}

export function invalidateMapSize() {
  if (map) {
    setTimeout(() => map.invalidateSize(), 80);
    setTimeout(() => map.invalidateSize(), 260);
  }
}

export function setTileLayer(style, shouldSave = true) {
  const provider = TILE_PROVIDERS[style] || TILE_PROVIDERS.street;
  state.tileStyle = style;
  if (shouldSave) saveState();

  if (tileLayer && map) map.removeLayer(tileLayer);
  if (map) {
    tileLayer = L.tileLayer(provider.url, {
      attribution: provider.attr,
      maxZoom: 19
    }).addTo(map);
  }

  ['street', 'light', 'sat'].forEach((key) => {
    const btn = document.getElementById(`tile-btn-${key}`);
    if (!btn) return;
    btn.className =
      key === style
        ? 'px-2.5 py-1.5 rounded-md transition bg-navy text-white'
        : 'px-2.5 py-1.5 rounded-md transition text-slate-600 hover:bg-slate-100';
  });
}

export function updateZoomVisibility() {
  if (!map || !cityDetailLayerGroup) return;
  const hintEl = document.getElementById('map-zoom-hint');
  if (state.activeTab === 'total') {
    const z = map.getZoom();
    if (z >= 10) {
      if (!map.hasLayer(cityDetailLayerGroup)) cityDetailLayerGroup.addTo(map);
      if (hintEl) hintEl.textContent = `City detail active (z${z})`;
    } else {
      if (map.hasLayer(cityDetailLayerGroup)) map.removeLayer(cityDetailLayerGroup);
      if (hintEl) hintEl.textContent = 'Zoom in (≥10) for city routes';
    }
  } else {
    if (!map.hasLayer(cityDetailLayerGroup)) cityDetailLayerGroup.addTo(map);
    if (hintEl) hintEl.textContent = navigator.onLine ? 'Esri Maps' : 'Offline Cache';
  }
}

function addRouteSegment(targetGroup, from, to, options = {}) {
  const { color = '#d95d39', dashed = false, transitBadgeText = '', arrowCount = 4 } = options;

  L.polyline([from, to], {
    color,
    weight: 3,
    opacity: 0.88,
    dashArray: dashed ? '7, 7' : null,
    renderer: svgRenderer
  }).addTo(targetGroup);

  const angle = calcBearing(from, to);
  const fractions = transitBadgeText
    ? arrowCount >= 4
      ? [0.18, 0.34, 0.66, 0.82]
      : [0.24, 0.76]
    : [0.2, 0.4, 0.6, 0.8];

  fractions.forEach((f) => {
    const pt = [from[0] + (to[0] - from[0]) * f, from[1] + (to[1] - from[1]) * f];
    const arrowIcon = L.divIcon({
      className: '',
      html: `<div style="transform: rotate(${angle}deg); width: 18px; height: 18px; display:flex; align-items:center; justify-content:center; pointer-events:none;">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="${color}" stroke="#ffffff" stroke-width="1.8">
          <path d="M12 2L20 20L12 15.5L4 20L12 2Z"/>
        </svg>
      </div>`,
      iconSize: [18, 18],
      iconAnchor: [9, 9]
    });
    L.marker(pt, { icon: arrowIcon, interactive: false }).addTo(targetGroup);
  });

  if (transitBadgeText) {
    const mid = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2];
    const badgeIcon = L.divIcon({
      className: 'transit-badge-wrapper',
      html: `<div class="transit-badge">${transitBadgeText}</div>`,
      iconSize: null
    });
    L.marker(mid, { icon: badgeIcon, interactive: false, zIndexOffset: 250 }).addTo(targetGroup);
  }
}

export function renderMap() {
  if (!map || !seaLayerGroup || !cityDetailLayerGroup) return;
  seaLayerGroup.clearLayers();
  cityDetailLayerGroup.clearLayers();
  portMarkerRefs = {};

  const heading = document.getElementById('map-heading');
  const subheading = document.getElementById('map-subheading');

  const activeDay = CRUISE_DAYS.find((d) => d.id === state.activeTab);
  if (state.activeTab === 'total' || (activeDay && !activeDay.isPort)) {
    const seaWaypoints = CRUISE_DAYS.map((d) => d.coords);

    for (let i = 0; i < seaWaypoints.length - 1; i++) {
      addRouteSegment(seaLayerGroup, seaWaypoints[i], seaWaypoints[i + 1], {
        color: '#0f2a44',
        dashed: true,
        arrowCount: 3
      });
    }

    const seaDay = CRUISE_DAYS.find((d) => d.id === 'dec11');
    if (seaDay) {
      const seaBadge = L.divIcon({
        className: 'transit-badge-wrapper',
        html: `<div class="sea-label-badge">⛵ Dec 11 · At Sea</div>`,
        iconSize: null
      });
      L.marker(seaDay.coords, { icon: seaBadge, interactive: false }).addTo(seaLayerGroup);
    }

    CRUISE_DAYS.forEach((d) => {
      if (d.id === 'dec11' || d.id === 'dec17') return;
      const isHighlight = activeDay && activeDay.id === d.id;
      const pinHtml = `<div class="map-pin" style="width:${isHighlight ? 32 : 26}px; height:${isHighlight ? 32 : 26}px; background:${isHighlight ? '#d95d39' : '#0f2a44'}; color:#fff;">⚓</div>`;
      const icon = L.divIcon({ className: '', html: pinHtml, iconSize: [30, 30], iconAnchor: [15, 15] });
      L.marker(d.coords, { icon }).addTo(seaLayerGroup).bindPopup(`
        <div class="text-xs">
          <div class="font-bold text-navy">${d.title}</div>
          <div class="text-slate-500 mt-0.5">${d.dateLabel} · ${d.portHours}</div>
        </div>
      `);

      if (d.isPort) {
        const ordered = getOrderedStopsForDay(d, state.selections, state.recommendedOrder);
        let prev = d.coords;
        ordered.forEach((s, idx) => {
          const t = estimateTransit(prev, [s.lat, s.lng], s.transitMode, d.id, idx === 0);
          addRouteSegment(cityDetailLayerGroup, prev, [s.lat, s.lng], {
            color: '#d95d39',
            transitBadgeText: `${t.icon} ${t.short}`,
            arrowCount: 4
          });
          const sIcon = L.divIcon({
            className: '',
            html: `<div class="map-pin" style="width:26px; height:26px; background:#d95d39; color:#fff;">${idx + 1}</div>`,
            iconSize: [26, 26],
            iconAnchor: [13, 13]
          });
          L.marker([s.lat, s.lng], { icon: sIcon }).addTo(cityDetailLayerGroup).bindPopup(`
            <div class="text-xs">
              <div class="font-bold text-navy">${idx + 1}. ${s.name}</div>
              <div class="text-slate-500 mt-0.5">${s.durationMin}m · ${s.priceEur === 0 ? 'Free' : '€' + s.priceEur}</div>
            </div>
          `);
          prev = [s.lat, s.lng];
        });
        if (ordered.length > 0) {
          const ret = estimateTransit(prev, d.coords, ordered[ordered.length - 1].transitMode, d.id, true);
          addRouteSegment(cityDetailLayerGroup, prev, d.coords, {
            color: '#64748b',
            dashed: true,
            transitBadgeText: `${ret.icon} ${ret.short}`,
            arrowCount: 2
          });
        }
      }
    });

    if (state.activeTab === 'total') {
      if (heading) heading.textContent = 'Western Mediterranean Route (Dec 10–17)';
      if (subheading) subheading.textContent = 'Tap any port or stop · City routes appear at zoom ≥10';
      map.fitBounds(L.latLngBounds(seaWaypoints), { padding: [36, 36] });
    } else if (activeDay) {
      if (heading) heading.textContent = activeDay.title;
      if (subheading) subheading.textContent = `${activeDay.dateLabel} · ${activeDay.portHours}`;
      map.setView(activeDay.coords, activeDay.id === 'dec11' ? 6 : 9);
    }
    updateZoomVisibility();
    return;
  }

  const day = activeDay;
  if (!day) return;
  if (heading) heading.textContent = `${day.shortName} Navigation Map`;
  if (subheading) subheading.textContent = `${day.terminalName} · Route & transit times`;

  const ordered = getOrderedStopsForDay(day, state.selections, state.recommendedOrder);
  const selectedMap = new Map(ordered.map((s, i) => [s.id, i + 1]));
  const boundsPts = [day.coords];

  const portIcon = L.divIcon({
    className: '',
    html: `<div class="map-pin" style="width:32px; height:32px; background:#0f2a44; color:#fff; font-size:14px;">⚓</div>`,
    iconSize: [32, 32],
    iconAnchor: [16, 16]
  });
  L.marker(day.coords, { icon: portIcon, zIndexOffset: 400 }).addTo(cityDetailLayerGroup).bindPopup(`
    <div class="text-xs">
      <div class="font-bold text-navy">${day.terminalName}</div>
      <div class="text-slate-500 mt-0.5">${day.portHours} · All Aboard ${day.allAboard}</div>
    </div>
  `);

  let prevCoords = day.coords;
  ordered.forEach((stop, idx) => {
    const t = estimateTransit(prevCoords, [stop.lat, stop.lng], stop.transitMode, day.id, idx === 0);
    addRouteSegment(cityDetailLayerGroup, prevCoords, [stop.lat, stop.lng], {
      color: '#d95d39',
      transitBadgeText: `${t.icon} ${t.short}`,
      arrowCount: 4
    });
    prevCoords = [stop.lat, stop.lng];
  });
  if (ordered.length > 0) {
    const ret = estimateTransit(prevCoords, day.coords, ordered[ordered.length - 1].transitMode, day.id, true);
    addRouteSegment(cityDetailLayerGroup, prevCoords, day.coords, {
      color: '#64748b',
      dashed: true,
      transitBadgeText: `${ret.icon} ${ret.short}`,
      arrowCount: 2
    });
  }

  day.stops.forEach((stop) => {
    const orderNum = selectedMap.get(stop.id);
    const isSel = Boolean(orderNum);
    boundsPts.push([stop.lat, stop.lng]);

    const pinHtml = isSel
      ? `<div id="pin-${stop.id}" class="map-pin" style="width:28px; height:28px; background:#d95d39; color:#fff;">${orderNum}</div>`
      : `<div id="pin-${stop.id}" class="map-pin" style="width:20px; height:20px; background:#94a3b8; color:#fff; font-size:10px;">•</div>`;
    const sz = isSel ? 28 : 20;
    const icon = L.divIcon({ className: '', html: pinHtml, iconSize: [sz, sz], iconAnchor: [sz / 2, sz / 2] });

    const marker = L.marker([stop.lat, stop.lng], { icon, zIndexOffset: isSel ? 300 : 100 })
      .addTo(cityDetailLayerGroup)
      .bindPopup(`
        <div class="text-xs max-w-[210px]">
          <div class="font-bold text-navy">${isSel ? orderNum + '. ' : ''}${stop.name}</div>
          <div class="text-slate-500 mt-0.5">${stop.durationMin}m · ${stop.priceEur === 0 ? 'Free' : '€' + stop.priceEur}</div>
          <button onclick="window.app.openDetailModal('${day.id}', '${stop.id}')" class="mt-2 px-2.5 py-1 rounded bg-terracotta text-white text-xs font-semibold">View Details →</button>
        </div>
      `);
    portMarkerRefs[stop.id] = marker;
  });

  const fitPts = ordered.length > 0 ? [day.coords, ...ordered.map((s) => [s.lat, s.lng])] : boundsPts;
  if (fitPts.length > 1) {
    map.fitBounds(L.latLngBounds(fitPts), { padding: [44, 44], maxZoom: 15 });
  } else {
    map.setView(day.coords, 13);
  }
  updateZoomVisibility();
}

export function focusMapOn(lat, lng, zoom = 15, label = '') {
  if (!map) return;
  map.flyTo([Number(lat), Number(lng)], zoom, { duration: 0.6 });
  if (label) {
    L.popup({ offset: [0, -10] })
      .setLatLng([Number(lat), Number(lng)])
      .setContent(`<div class="text-xs font-bold text-navy">${label}</div>`)
      .openOn(map);
  }
  map.once('moveend', updateZoomVisibility);
}

export function pulseStopMarker(stop) {
  if (!map || !stop) return;
  map.flyTo([stop.lat, stop.lng], 15, { duration: 0.55 });
  const pinEl = document.getElementById(`pin-${stop.id}`);
  if (pinEl) {
    pinEl.classList.remove('map-pin-pulse');
    void pinEl.offsetWidth;
    pinEl.classList.add('map-pin-pulse');
  }
  if (portMarkerRefs[stop.id]) portMarkerRefs[stop.id].openPopup();
}

// =========================================================================
// OFFLINE MAP TILE PRE-CACHER (Esri Street Tiles into Cache Storage)
// =========================================================================
function latLngToTile(lat, lng, z) {
  const n = 2 ** z;
  const x = Math.floor(((lng + 180) / 360) * n);
  const latRad = (lat * Math.PI) / 180;
  const y = Math.floor(((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n);
  return { x, y };
}

export function buildPortTileUrls() {
  const urlTemplate = TILE_PROVIDERS.street.url;
  const urls = new Set();

  // Overview Mediterranean tiles (z5–z6)
  for (let z = 5; z <= 6; z++) {
    const minT = latLngToTile(44.8, -1.0, z);
    const maxT = latLngToTile(38.8, 12.2, z);
    for (let x = minT.x; x <= maxT.x; x++) {
      for (let y = minT.y; y <= maxT.y; y++) {
        urls.add(urlTemplate.replace('{z}', z).replace('{y}', y).replace('{x}', x));
      }
    }
  }

  // City-level tiles (z12–z14) for each port bounding box
  CRUISE_DAYS.filter((d) => d.isPort).forEach((day) => {
    const pts = [day.coords, ...day.stops.map((s) => [s.lat, s.lng])];
    const lats = pts.map((p) => p[0]);
    const lngs = pts.map((p) => p[1]);
    const pad = day.id === 'dec16' ? 0.04 : 0.015;
    const maxLat = Math.max(...lats) + pad;
    const minLat = Math.min(...lats) - pad;
    const minLng = Math.min(...lngs) - pad;
    const maxLng = Math.max(...lngs) + pad;

    const zooms = day.id === 'dec16' ? [10, 12] : [12, 13, 14];
    zooms.forEach((z) => {
      const nw = latLngToTile(maxLat, minLng, z);
      const se = latLngToTile(minLat, maxLng, z);
      for (let x = nw.x; x <= se.x; x++) {
        for (let y = nw.y; y <= se.y; y++) {
          urls.add(urlTemplate.replace('{z}', z).replace('{y}', y).replace('{x}', x));
        }
      }
    });
  });

  return Array.from(urls);
}

export async function precacheOfflineMapTiles(onProgress) {
  if (!('caches' in window)) {
    throw new Error('Browser Cache API not available.');
  }
  const urls = buildPortTileUrls();
  const cache = await caches.open('esri-map-tiles-v1');
  let done = 0;
  let cachedCount = 0;

  const BATCH_SIZE = 8;
  for (let i = 0; i < urls.length; i += BATCH_SIZE) {
    const batch = urls.slice(i, i + BATCH_SIZE);
    await Promise.all(
      batch.map(async (url) => {
        try {
          const existing = await cache.match(url);
          if (!existing) {
            const res = await fetch(url, { mode: 'cors' });
            if (res.ok) {
              await cache.put(url, res);
              cachedCount++;
            }
          } else {
            cachedCount++;
          }
        } catch {
          // Skip individual tile failure
        } finally {
          done++;
          if (onProgress) onProgress(done, urls.length);
        }
      })
    );
  }
  return { total: urls.length, cached: cachedCount };
}
