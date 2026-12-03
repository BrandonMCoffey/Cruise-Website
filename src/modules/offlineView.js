import { CRUISE_DAYS } from '../data/cruiseDays.js';
import { FULL_TRIP_PDF } from '../data/stopRatings.js';

export function renderOfflineHubHtml({ isOnline, tileCacheStatus }) {
  return `
    <div class="space-y-5">
      <!-- Status Banner -->
      <div class="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div class="inline-flex items-center gap-2 text-xs font-semibold px-2.5 py-1 rounded-full ${
              isOnline ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-amber-50 text-amber-900 border border-amber-200'
            }">
              <span class="w-2 h-2 rounded-full ${isOnline ? 'bg-emerald-500' : 'bg-amber-500'}"></span>
              <span>${isOnline ? 'Online · PWA Offline App Ready' : 'Offline Mode Active · Local Data Loaded'}</span>
            </div>
            <h2 class="font-serif text-2xl font-bold text-navy mt-2">Offline Travel Pack &amp; Day PDFs</h2>
            <p class="text-sm text-slate-600 mt-1 leading-relaxed">
              Every PDF below is cleanly spaced for easy phone reading and packed with <strong>clickable Google Maps links (full-day routes, turn-by-turn transit directions, and every landmark), street addresses, GPS coordinates, schedules, taxi cards, and safety tips</strong>.
            </p>
          </div>
        </div>
      </div>

      <!-- Featured Complete Trip PDF -->
      <div class="bg-navy text-white rounded-xl p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div class="space-y-1">
          <div class="text-[11px] uppercase tracking-wider text-terracotta-soft/90 font-semibold">Recommended Download</div>
          <h3 class="font-serif text-lg sm:text-xl font-bold">${FULL_TRIP_PDF.label}</h3>
          <p class="text-xs sm:text-sm text-slate-200 leading-relaxed">${FULL_TRIP_PDF.subtitle}</p>
        </div>
        <div class="flex flex-wrap items-center gap-2 shrink-0">
          <a href="./pdfs/${FULL_TRIP_PDF.filename}" download="${FULL_TRIP_PDF.filename}"
            class="px-4 py-2.5 rounded-lg bg-terracotta hover:bg-terracotta-dark text-white text-xs sm:text-sm font-semibold transition inline-flex items-center gap-2">
            <span>⬇ Download Full PDF</span>
          </a>
          <a href="./pdfs/${FULL_TRIP_PDF.filename}" target="_blank" rel="noopener noreferrer"
            class="px-3.5 py-2.5 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs sm:text-sm font-semibold transition">
            Open ↗
          </a>
        </div>
      </div>

      <!-- Individual Day PDFs -->
      <div class="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 class="font-serif text-lg font-bold text-navy">Per-Day Offline PDF Guides (Dec 10–17)</h3>
            <p class="text-xs text-slate-500 mt-0.5">Save individual days to Apple Books, Files, or Google Drive before going ashore.</p>
          </div>
          <button type="button" onclick="window.app.openPrintModal()"
            class="px-3.5 py-2 rounded-lg border border-slate-300 text-navy hover:bg-alabaster text-xs font-semibold transition">
            Print / Save My Custom Selections
          </button>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          ${CRUISE_DAYS.map((day) => `
            <div class="rounded-xl border border-slate-200 p-3.5 hover:border-navy/40 transition flex flex-col justify-between gap-3 bg-alabaster/40">
              <div>
                <div class="flex items-center justify-between gap-2">
                  <span class="text-[11px] font-bold uppercase tracking-wider ${day.isPort ? 'text-terracotta' : 'text-slate-500'}">${day.dateLabel}</span>
                  <span class="text-[11px] font-semibold text-slate-500">${day.portHours}</span>
                </div>
                <div class="font-serif text-base font-bold text-navy mt-0.5">${day.title}</div>
                <div class="text-xs text-slate-500 mt-1">
                  ${
                    day.isPort
                      ? `Clickable Google Maps routes &amp; pins · ${day.stops.length} stops · All Aboard ${day.allAboard} · Taxi Card`
                      : 'Google Maps terminal link · Embarkation / sea logistics checklist'
                  }
                </div>
              </div>
              <div class="flex items-center gap-2">
                <a href="./pdfs/${day.pdfFile}" download="${day.pdfFile}"
                  class="flex-1 text-center px-3 py-2 rounded-lg bg-navy hover:bg-navy-dark text-white text-xs font-semibold transition">
                  ⬇ Download PDF
                </a>
                <a href="./pdfs/${day.pdfFile}" target="_blank" rel="noopener noreferrer"
                  class="px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-navy text-xs font-semibold transition">
                  View
                </a>
              </div>
            </div>
          `).join('')}
        </div>
      </div>

      <!-- Interactive Map Tile Pre-Cacher & PWA Tips -->
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div class="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-3">
          <h3 class="font-serif text-base font-bold text-navy">Pre-Cache Interactive Map Tiles</h3>
          <p class="text-xs text-slate-600 leading-relaxed">
            While on home or hotel Wi-Fi, tap below to save street-level Esri map tiles for Valencia, Barcelona, Marseille, Genoa, and Livorno directly into your phone’s browser cache.
          </p>
          <button type="button" id="precache-tiles-btn" onclick="window.app.runTilePrecache()"
            class="w-full px-4 py-2.5 rounded-lg bg-navy hover:bg-navy-dark text-white text-xs sm:text-sm font-semibold transition disabled:opacity-50"
            ${!isOnline ? 'disabled' : ''}>
            ${isOnline ? '🗺️ Save Port Map Tiles for Offline Use' : 'Connect to Wi-Fi to Download Map Tiles'}
          </button>
          <div id="tile-cache-progress" class="text-xs text-slate-600 font-medium">${tileCacheStatus || ''}</div>
        </div>

        <div class="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-3">
          <h3 class="font-serif text-base font-bold text-navy">Install as Offline Phone App</h3>
          <ul class="text-xs text-slate-600 space-y-2 leading-relaxed">
            <li><strong class="text-navy">iPhone (Safari):</strong> Tap the <strong>Share</strong> button → <strong>Add to Home Screen</strong>. Open once on Wi-Fi so all photos and PDFs cache automatically.</li>
            <li><strong class="text-navy">Android (Chrome):</strong> Tap the <strong>⋮ menu</strong> → <strong>Install App</strong> or <strong>Add to Home screen</strong>.</li>
            <li><strong class="text-navy">Reset Plan:</strong> <button type="button" onclick="window.app.resetDefaults()" class="underline text-terracotta font-semibold hover:text-terracotta-dark">Restore recommended default stops</button></li>
          </ul>
        </div>
      </div>
    </div>
  `;
}
