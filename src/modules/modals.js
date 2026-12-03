import { CRUISE_DAYS } from '../data/cruiseDays.js';
import { PORT_TRANSIT_GUIDES } from '../data/transitGuides.js';
import { state } from './state.js';
import { getInitialPhotosForStop, fetchWikiPhotosForStop, wikiPhotoCache } from './photos.js';

let modalGalleryPhotos = [];
let modalGalleryIdx = 0;
let modalGalleryCaption = '';
let touchStartX = 0;

export function showToast(message) {
  let toast = document.getElementById('app-toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'app-toast';
    toast.className =
      'fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-[10000] bg-navy text-white text-xs sm:text-sm font-semibold px-4 py-2.5 rounded-full shadow-lg pointer-events-none toast-anim';
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.classList.remove('hidden');
  clearTimeout(window.__toastTimer);
  window.__toastTimer = setTimeout(() => {
    toast.classList.add('hidden');
  }, 2400);
}

export async function copyAddressToClipboard(text) {
  try {
    await navigator.clipboard.writeText(text);
    showToast('Address copied for offline Maps!');
  } catch {
    showToast('Copy failed — select address manually');
  }
}

export function openTaxiCardModal(dayId) {
  const day = CRUISE_DAYS.find((d) => d.id === dayId);
  if (!day || !day.isPort) return;
  const guide = PORT_TRANSIT_GUIDES[dayId];
  const modal = document.getElementById('taxi-modal');
  const content = document.getElementById('taxi-modal-content');
  if (!modal || !content) return;

  content.innerHTML = `
    <div class="bg-navy text-white px-5 py-4 flex items-center justify-between gap-3">
      <div>
        <div class="text-[11px] uppercase tracking-wider text-slate-300 font-semibold">Offline Driver Card · ${day.shortName}</div>
        <h3 class="font-serif text-lg font-bold">Show to Taxi Driver</h3>
      </div>
      <button type="button" onclick="window.app.closeTaxiCardModal()" class="w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white font-bold flex items-center justify-center">✕</button>
    </div>
    <div class="p-6 space-y-5">
      <div class="bg-amber-50 border-2 border-amber-300 rounded-2xl p-5 text-center space-y-3">
        <div class="text-xs font-bold uppercase tracking-wider text-amber-900">Return to Ship · MSC Sinfonia</div>
        <p class="font-serif text-xl sm:text-2xl font-bold text-navy leading-snug">
          “${guide?.taxiPhrase || day.terminalAddress}”
        </p>
        <div class="pt-2 border-t border-amber-200 text-sm font-semibold text-slate-800">
          ${day.terminalName}
        </div>
        <div class="text-sm text-slate-700">${day.terminalAddress}</div>
      </div>

      <div class="flex items-center justify-between bg-alabaster rounded-xl px-4 py-3 border border-slate-200 text-xs">
        <span class="font-semibold text-slate-600">All-Aboard Deadline</span>
        <span class="font-bold text-terracotta text-sm">${day.allAboard} (Sails ${day.departTime})</span>
      </div>

      <div class="flex gap-2.5">
        <button type="button" onclick="window.app.copyAddress('${day.terminalAddress.replace(/'/g, "\\'")}')"
          class="flex-1 px-4 py-3 rounded-xl bg-navy hover:bg-navy-dark text-white text-sm font-semibold transition">
          📋 Copy Terminal Address
        </button>
        <button type="button" onclick="window.app.closeTaxiCardModal()"
          class="px-4 py-3 rounded-xl border border-slate-300 text-slate-700 text-sm font-semibold">
          Done
        </button>
      </div>
    </div>
  `;
  modal.classList.remove('hidden');
}

export function closeTaxiCardModal() {
  document.getElementById('taxi-modal')?.classList.add('hidden');
}

export function openDetailModal(dayId, stopId) {
  const day = CRUISE_DAYS.find((d) => d.id === dayId);
  const stop = day?.stops.find((s) => s.id === stopId);
  if (!stop) return;

  const isAdded = (state.selections[dayId] || []).includes(stopId);
  modalGalleryPhotos = getInitialPhotosForStop(stop);
  modalGalleryIdx = 0;
  modalGalleryCaption = stop.name;

  renderModalContent(day, stop, isAdded);
  document.getElementById('detail-modal')?.classList.remove('hidden');

  if (!wikiPhotoCache[stop.id] && navigator.onLine) {
    fetchWikiPhotosForStop(stop).then((photos) => {
      modalGalleryPhotos = photos;
      renderModalGalleryOnly(stop.name);
    });
  }
}

export function closeDetailModal() {
  document.getElementById('detail-modal')?.classList.add('hidden');
}

export function renderModalGalleryOnly(altText) {
  const hero = document.getElementById('modal-hero-img');
  const strip = document.getElementById('modal-thumb-strip');
  const counter = document.getElementById('modal-photo-counter');
  if (hero && modalGalleryPhotos[modalGalleryIdx]) {
    hero.dataset.fallbackApplied = '0';
    hero.src = modalGalleryPhotos[modalGalleryIdx];
  }
  if (counter) counter.textContent = `${modalGalleryIdx + 1} / ${modalGalleryPhotos.length}`;
  if (strip) {
    strip.innerHTML = modalGalleryPhotos
      .map(
        (url, i) => `
      <button type="button" onclick="window.app.setModalPhoto(${i})" class="w-16 h-12 rounded-md overflow-hidden border-2 shrink-0 transition ${
        i === modalGalleryIdx ? 'border-terracotta' : 'border-slate-200 hover:border-navy'
      }">
        <img src="${url}" alt="${altText}" onerror="window.handleImgError(this)" class="w-full h-full object-cover" />
      </button>
    `
      )
      .join('');
  }
}

export function setModalPhoto(idx) {
  if (!modalGalleryPhotos.length) return;
  modalGalleryIdx = (idx + modalGalleryPhotos.length) % modalGalleryPhotos.length;
  renderModalGalleryOnly(modalGalleryCaption || 'Stop photo');
}

export function openPhotoLightbox() {
  if (!modalGalleryPhotos.length) return;
  updateLightboxImage();
  document.getElementById('photo-lightbox')?.classList.remove('hidden');
}

export function closePhotoLightbox() {
  document.getElementById('photo-lightbox')?.classList.add('hidden');
}

export function stepLightboxPhoto(delta) {
  if (!modalGalleryPhotos.length) return;
  modalGalleryIdx = (modalGalleryIdx + delta + modalGalleryPhotos.length) % modalGalleryPhotos.length;
  renderModalGalleryOnly(modalGalleryCaption || 'Stop photo');
  updateLightboxImage();
}

function updateLightboxImage() {
  const img = document.getElementById('lightbox-img');
  const cap = document.getElementById('lightbox-caption');
  const cnt = document.getElementById('lightbox-counter');
  if (img) {
    img.dataset.fallbackApplied = '0';
    img.src = modalGalleryPhotos[modalGalleryIdx];
    img.alt = modalGalleryCaption || 'Stop photo';
  }
  if (cap) cap.textContent = modalGalleryCaption || 'Photo';
  if (cnt) cnt.textContent = `${modalGalleryIdx + 1} / ${modalGalleryPhotos.length}`;
}

export function initLightboxGestures() {
  const lb = document.getElementById('photo-lightbox');
  if (lb) {
    lb.addEventListener(
      'touchstart',
      (e) => {
        touchStartX = e.changedTouches[0]?.screenX || 0;
      },
      { passive: true }
    );
    lb.addEventListener(
      'touchend',
      (e) => {
        const endX = e.changedTouches[0]?.screenX || 0;
        const diff = endX - touchStartX;
        if (Math.abs(diff) > 45) {
          stepLightboxPhoto(diff > 0 ? -1 : 1);
        }
      },
      { passive: true }
    );
  }

  window.addEventListener('keydown', (e) => {
    const lightbox = document.getElementById('photo-lightbox');
    if (lightbox && !lightbox.classList.contains('hidden')) {
      if (e.key === 'Escape') closePhotoLightbox();
      else if (e.key === 'ArrowLeft') stepLightboxPhoto(-1);
      else if (e.key === 'ArrowRight') stepLightboxPhoto(1);
      return;
    }
    if (e.key === 'Escape') {
      closeDetailModal();
      closeTransitModal();
      closeTaxiCardModal();
      document.getElementById('print-modal')?.classList.add('hidden');
    }
  });
}

function renderModalContent(day, stop, isAdded) {
  const addressText = stop.address || `${stop.name}, ${day.shortName}`;
  const gmapsSearchUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(stop.name + ', ' + addressText)}`;
  const safeAddr = addressText.replace(/'/g, "\\'");

  document.getElementById('detail-modal-content').innerHTML = `
    <div class="relative h-56 sm:h-72 bg-[#0f172a] flex items-center justify-center shrink-0">
      <img id="modal-hero-img" src="${modalGalleryPhotos[0]}" data-fallback="${stop.fallbackImg}" alt="${stop.name}" onerror="window.handleImgError(this)"
        onclick="window.app.openPhotoLightbox()"
        class="w-full h-full object-contain cursor-zoom-in" title="Tap for Fullscreen" />
      <button type="button" onclick="window.app.openPhotoLightbox()" class="absolute top-3 right-14 px-3 h-10 rounded-full bg-slate-900/80 hover:bg-slate-900 text-white text-xs font-semibold shadow border border-white/20 flex items-center gap-1 transition">
        <span>⛶</span><span class="hidden sm:inline">Fullscreen</span>
      </button>
      <button type="button" onclick="window.app.closeDetailModal()" class="absolute top-3 right-3 w-10 h-10 rounded-full bg-white/95 hover:bg-white text-slate-800 font-bold shadow flex items-center justify-center">✕</button>
      <button type="button" onclick="window.app.setModalPhoto(${modalGalleryIdx - 1})" class="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 hover:bg-white text-navy font-bold shadow flex items-center justify-center text-lg">‹</button>
      <button type="button" onclick="window.app.setModalPhoto(${modalGalleryIdx + 1})" class="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 hover:bg-white text-navy font-bold shadow flex items-center justify-center text-lg">›</button>
      <span id="modal-photo-counter" class="absolute bottom-3 right-3 bg-slate-900/75 text-white text-xs font-semibold px-2.5 py-1 rounded-full">
        1 / ${modalGalleryPhotos.length}
      </span>
    </div>

    <div id="modal-thumb-strip" class="px-5 pt-3 flex items-center gap-2 overflow-x-auto no-scrollbar shrink-0">
      ${modalGalleryPhotos
        .map(
          (url, i) => `
        <button type="button" onclick="window.app.setModalPhoto(${i})" class="w-16 h-12 rounded-md overflow-hidden border-2 shrink-0 transition ${
          i === 0 ? 'border-terracotta' : 'border-slate-200 hover:border-navy'
        }">
          <img src="${url}" data-fallback="${stop.fallbackImg}" alt="${stop.name}" onerror="window.handleImgError(this)" class="w-full h-full object-cover" />
        </button>
      `
        )
        .join('')}
    </div>

    <div class="p-5 sm:p-6 space-y-4">
      <div class="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div class="text-xs font-semibold text-terracotta">${day.shortName} · ${stop.category} · ${stop.overlapType === 'fixed' ? 'Fixed Time' : 'Flexible'}</div>
          <h2 class="font-serif text-xl sm:text-2xl font-bold text-navy mt-0.5">${stop.name}</h2>
          <div class="text-xs text-slate-500 mt-1 font-medium">${stop.durationMin} min · ${stop.priceEur === 0 ? 'Free' : '€' + stop.priceEur} · ${stop.bestTimeLabel}</div>
        </div>
        <button type="button" onclick="window.app.toggleStop('${day.id}', '${stop.id}'); window.app.openDetailModal('${day.id}', '${stop.id}');"
          class="px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition ${
            isAdded ? 'bg-terracotta text-white hover:bg-terracotta-dark' : 'bg-navy text-white hover:bg-navy-dark'
          }">
          ${isAdded ? '✓ In Your Day' : '+ Add to Day'}
        </button>
      </div>

      <!-- Exact Address + Offline Copy + Google Maps -->
      <div class="bg-slate-50 rounded-xl px-4 py-3 border border-slate-200 text-xs space-y-2">
        <div class="flex items-start gap-2">
          <span class="shrink-0">📍</span>
          <span class="text-slate-800 font-medium">${addressText}</span>
        </div>
        <div class="flex flex-wrap items-center gap-2 pt-1">
          <button type="button" onclick="window.app.copyAddress('${safeAddr}')"
            class="px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-navy font-semibold hover:bg-alabaster transition">
            📋 Copy Address
          </button>
          <button type="button" onclick="window.app.showStopOnMap('${day.id}', '${stop.id}')"
            class="px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-navy font-semibold hover:bg-alabaster transition">
            🗺️ Show on Map
          </button>
          <a href="${gmapsSearchUrl}" target="_blank" rel="noopener noreferrer"
            class="px-3 py-1.5 rounded-lg text-navy hover:text-terracotta font-semibold underline underline-offset-2">
            Google Maps ↗
          </a>
        </div>
      </div>

      <p class="text-sm text-slate-700 leading-relaxed">${stop.summary}</p>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5 bg-alabaster rounded-xl p-4 border border-slate-200 text-xs">
        <div>
          <div class="font-bold text-navy mb-1">Solo Female Safety (${stop.soloRating}/5)</div>
          <p class="text-slate-600 leading-relaxed">${stop.soloTip}</p>
        </div>
        <div>
          <div class="font-bold text-navy mb-1">English Ease (${stop.englishRating}/5)</div>
          <p class="text-slate-600 leading-relaxed">${stop.dayOfWeekNote}</p>
        </div>
      </div>

      ${
        stop.links && stop.links.length
          ? `
        <div class="flex flex-wrap items-center gap-2 pt-1">
          ${stop.links
            .map(
              (l) => `
            <a href="${l.url}" target="_blank" rel="noopener noreferrer"
              class="px-3.5 py-2.5 rounded-xl text-xs font-semibold transition inline-flex items-center gap-1.5 ${
                l.sourceType === 'Viator'
                  ? 'bg-terracotta hover:bg-terracotta-dark text-white'
                  : l.sourceType === 'Reddit'
                    ? 'bg-orange-50 border border-orange-200 text-orange-800 hover:bg-orange-100'
                    : 'border border-slate-300 text-navy hover:bg-alabaster'
              }">
              <span>${l.label}</span>
              <span class="opacity-75">(${l.sourceType}) ↗</span>
            </a>
          `
            )
            .join('')}
        </div>
      `
          : ''
      }
    </div>
  `;
}

export function openTransitModal(block) {
  if (!block) return;
  const guide = PORT_TRANSIT_GUIDES[block.dayId] || {
    city: 'Port',
    howToBook: 'Use official metered taxis at the port rank or local public transit apps.',
    safety: 'Keep belongings zipped and allow a 60-minute buffer before All-Aboard.'
  };
  const travelMode = block.transit.mode === 'walk' ? 'walking' : block.transit.mode === 'taxi' ? 'driving' : 'transit';
  const gmapsDirUrl = `https://www.google.com/maps/dir/?api=1&origin=${block.fromCoords[0]},${block.fromCoords[1]}&destination=${block.toCoords[0]},${block.toCoords[1]}&travelmode=${travelMode}`;

  document.getElementById('transit-modal-content').innerHTML = `
    <div class="px-5 py-4 bg-navy text-white flex items-start justify-between gap-3">
      <div class="min-w-0">
        <div class="text-[11px] uppercase tracking-wider text-slate-300 font-semibold">${guide.city} Transit &amp; Safety Guide</div>
        <h3 class="font-serif text-lg font-bold leading-snug mt-0.5">${block.fromName} → ${block.toName}</h3>
        <div class="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-slate-200">
          <span>${block.transit.icon} ${block.transit.modeName}</span>
          <span>·</span>
          <span>~${block.transit.short}</span>
          <span>·</span>
          <span class="font-bold text-white">${block.transit.costLabel}</span>
        </div>
      </div>
      <button type="button" onclick="window.app.closeTransitModal()" class="w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white font-bold flex items-center justify-center shrink-0">✕</button>
    </div>

    <div class="p-5 space-y-4 text-sm">
      <div class="bg-alabaster rounded-xl p-4 border border-slate-200">
        <div class="text-xs font-bold uppercase tracking-wider text-navy mb-1">How to Call a Taxi / Book Transit (2026)</div>
        <p class="text-xs sm:text-sm text-slate-700 leading-relaxed">${guide.howToBook}</p>
      </div>

      <div class="bg-amber-50/70 rounded-xl p-4 border border-amber-200/80">
        <div class="text-xs font-bold uppercase tracking-wider text-amber-900 mb-1">Solo Female &amp; Practical Safety Tips</div>
        <p class="text-xs sm:text-sm text-amber-950/90 leading-relaxed">${guide.safety}</p>
      </div>

      <div class="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-1">
        <a href="${gmapsDirUrl}" target="_blank" rel="noopener noreferrer"
          class="flex-1 text-center px-4 py-3 rounded-xl bg-terracotta hover:bg-terracotta-dark text-white text-xs sm:text-sm font-semibold transition">
          Open Live Directions on Google Maps ↗
        </a>
        <button type="button" onclick="window.app.closeTransitModal()" class="px-4 py-3 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs sm:text-sm font-semibold transition">
          Close
        </button>
      </div>
    </div>
  `;
  document.getElementById('transit-modal')?.classList.remove('hidden');
}

export function closeTransitModal() {
  document.getElementById('transit-modal')?.classList.add('hidden');
}
