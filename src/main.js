import './styles/main.css';
import { CRUISE_DAYS } from './data/cruiseDays.js';
import { STOP_RATINGS } from './data/stopRatings.js';
import { PORT_TRANSIT_GUIDES } from './data/transitGuides.js';
import { state, saveState, resetSelectionsToDefault, isMobileViewport } from './modules/state.js';
import {
  buildCalendarSchedule,
  formatMinToTime,
  formatTransitDuration,
  getOrderedStopsForDay,
  parseTimeToMin
} from './modules/scheduler.js';
import { handleImgError, getPrimaryStopPhoto, wikiPhotoCache } from './modules/photos.js';
import {
  initMap,
  renderMap,
  setTileLayer,
  focusMapOn,
  pulseStopMarker,
  invalidateMapSize,
  precacheOfflineMapTiles
} from './modules/mapView.js';
import { renderOfflineHubHtml } from './modules/offlineView.js';
import {
  openDetailModal,
  closeDetailModal,
  setModalPhoto,
  openPhotoLightbox,
  closePhotoLightbox,
  stepLightboxPhoto,
  initLightboxGestures,
  openTransitModal,
  closeTransitModal,
  openTaxiCardModal,
  closeTaxiCardModal,
  copyAddressToClipboard,
  showToast
} from './modules/modals.js';

let currentDayTransitBlocks = [];
let tileCacheStatus = '';

window.handleImgError = handleImgError;

function updateOnlineIndicator() {
  const pill = document.getElementById('online-status-pill');
  if (!pill) return;
  if (navigator.onLine) {
    pill.className =
      'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0';
    pill.innerHTML = `<span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span><span class="hidden sm:inline">Offline Ready</span>`;
  } else {
    pill.className =
      'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-50 text-amber-800 border border-amber-200 shrink-0';
    pill.innerHTML = `<span class="w-1.5 h-1.5 rounded-full bg-amber-500"></span><span>Offline</span>`;
  }
}

function renderHeaderBudget() {
  let totalCost = 0;
  let totalStops = 0;
  CRUISE_DAYS.filter((d) => d.isPort).forEach((day) => {
    (state.selections[day.id] || []).forEach((id) => {
      const s = day.stops.find((x) => x.id === id);
      if (s) {
        totalCost += s.priceEur;
        totalStops++;
      }
    });
  });
  const el = document.getElementById('header-budget');
  if (el) el.textContent = `€${totalCost.toLocaleString()} · ${totalStops} stops`;
}

function renderNavTabs() {
  const tabs = [
    { id: 'total', label: 'Total Trip' },
    ...CRUISE_DAYS.map((d) => ({ id: d.id, label: d.tabLabel })),
    { id: 'offline', label: '📥 Offline PDFs' }
  ];
  const container = document.getElementById('nav-tabs');
  if (!container) return;

  container.innerHTML = tabs
    .map((t) => {
      const active = state.activeTab === t.id;
      return `
        <button type="button" onclick="window.app.selectTab('${t.id}')"
          class="shrink-0 px-3.5 py-2 rounded-lg text-xs font-semibold transition ${
            active ? 'bg-navy text-white shadow-sm' : 'text-slate-600 hover:bg-white hover:text-navy'
          }">
          ${t.label}
        </button>
      `;
    })
    .join('');
}

function applyResponsiveVisibility() {
  const leftCol = document.getElementById('left-column');
  const rightCol = document.getElementById('right-column');
  const mapCard = document.getElementById('map-card');
  const timelineCard = document.getElementById('timeline-card');
  const scorecardCard = document.getElementById('scorecard-card');

  const day = CRUISE_DAYS.find((d) => d.id === state.activeTab);
  const isPort = Boolean(day && day.isPort);
  const isOfflineTab = state.activeTab === 'offline';

  if (!isMobileViewport()) {
    // Desktop: always show 2-column layout (except offline tab spans full width)
    if (isOfflineTab) {
      leftCol?.classList.add('hidden');
      rightCol?.classList.remove('hidden', 'lg:col-span-7');
      rightCol?.classList.add('lg:col-span-12');
    } else {
      leftCol?.classList.remove('hidden');
      rightCol?.classList.remove('hidden', 'lg:col-span-12');
      rightCol?.classList.add('lg:col-span-7');
      mapCard?.classList.remove('hidden');
      timelineCard?.classList.toggle('hidden', !isPort);
      scorecardCard?.classList.toggle('hidden', !isPort);
    }
    return;
  }

  // Mobile (< 1024px): show only the active pane from bottom nav
  rightCol?.classList.remove('lg:col-span-12');
  rightCol?.classList.add('lg:col-span-7');

  if (isOfflineTab || state.mobilePane === 'offline') {
    leftCol?.classList.add('hidden');
    rightCol?.classList.remove('hidden');
    return;
  }

  if (state.mobilePane === 'map') {
    leftCol?.classList.remove('hidden');
    rightCol?.classList.add('hidden');
    mapCard?.classList.remove('hidden');
    timelineCard?.classList.add('hidden');
    scorecardCard?.classList.add('hidden');
    invalidateMapSize();
  } else if (state.mobilePane === 'schedule' && isPort) {
    leftCol?.classList.remove('hidden');
    rightCol?.classList.add('hidden');
    mapCard?.classList.add('hidden');
    timelineCard?.classList.remove('hidden');
    scorecardCard?.classList.remove('hidden');
  } else {
    // 'stops' or 'tips' or non-port overview
    leftCol?.classList.add('hidden');
    rightCol?.classList.remove('hidden');
  }
}

function renderMobileBottomNav() {
  const navInner = document.getElementById('mobile-bottom-nav-inner');
  if (!navInner) return;

  const day = CRUISE_DAYS.find((d) => d.id === state.activeTab);
  const isPort = Boolean(day && day.isPort);
  const isOfflineTab = state.activeTab === 'offline';

  let items;
  if (isPort) {
    items = [
      { id: 'stops', icon: '🏛️', label: 'Stops' },
      { id: 'schedule', icon: '🗓️', label: 'Schedule' },
      { id: 'map', icon: '🗺️', label: 'Map' },
      { id: 'tips', icon: '💡', label: 'Tips' },
      { id: 'offline', icon: '📥', label: 'PDFs' }
    ];
    navInner.className = 'max-w-lg mx-auto grid grid-cols-5 px-1 pt-1.5';
  } else {
    items = [
      { id: 'stops', icon: '🧭', label: 'Overview' },
      { id: 'map', icon: '🗺️', label: 'Map' },
      { id: 'offline', icon: '📥', label: 'Offline PDFs' }
    ];
    navInner.className = 'max-w-lg mx-auto grid grid-cols-3 px-2 pt-1.5';
  }

  const activePane = isOfflineTab ? 'offline' : state.mobilePane;

  navInner.innerHTML = items
    .map((item) => {
      const active = activePane === item.id;
      return `
        <button type="button" onclick="window.app.setMobilePane('${item.id}')"
          class="flex flex-col items-center justify-center py-1.5 rounded-xl transition ${
            active ? 'text-terracotta font-bold bg-terracotta-soft/70' : 'text-slate-500 font-medium hover:text-navy'
          }">
          <span class="text-lg leading-none">${item.icon}</span>
          <span class="text-[11px] mt-1 leading-none">${item.label}</span>
        </button>
      `;
    })
    .join('');
}

function renderLeftColumn() {
  const day = CRUISE_DAYS.find((d) => d.id === state.activeTab);
  if (!day || !day.isPort) return;

  const recToggle = document.getElementById('recommended-toggle');
  if (recToggle) recToggle.checked = state.recommendedOrder;

  const { blocks, stops, overlaps, warnings, dockMin, departMin } = buildCalendarSchedule(
    day,
    state.selections,
    state.recommendedOrder
  );
  const subtitleEl = document.getElementById('timeline-subtitle');
  if (subtitleEl) {
    subtitleEl.textContent = `${day.portHours} · ${stops.length} stop${stops.length === 1 ? '' : 's'} scheduled`;
  }

  const warnEl = document.getElementById('timeline-warning');
  if (warnEl) {
    if (warnings.length > 0) {
      warnEl.classList.remove('hidden');
      warnEl.innerHTML = warnings
        .map(
          (w) => `
          <div class="flex items-start gap-2">
            <span class="shrink-0 font-bold ${w.severity === 'hard' ? 'text-red-700' : 'text-amber-700'}">${
              w.severity === 'hard' ? '⛔' : '⚠️'
            }</span>
            <span>${w.text}</span>
          </div>
        `
        )
        .join('');
    } else {
      warnEl.classList.add('hidden');
    }
  }

  const PX_PER_MIN = 1.0;
  const startHour = Math.floor(dockMin / 60);
  const endHour = Math.ceil(departMin / 60);
  const gridStartMin = startHour * 60;
  const totalHeight = (endHour - startHour) * 60 * PX_PER_MIN;

  let hourLinesHtml = '';
  for (let h = startHour; h <= endHour; h++) {
    const top = (h * 60 - gridStartMin) * PX_PER_MIN;
    hourLinesHtml += `
      <div class="absolute left-0 right-0 flex items-start pointer-events-none" style="top:${top}px;">
        <span class="w-11 text-[10px] font-semibold text-slate-400 -mt-1.5 select-none">${String(h).padStart(2, '0')}:00</span>
        <div class="flex-1 border-t border-slate-100"></div>
      </div>
    `;
  }

  currentDayTransitBlocks = [];
  const blocksHtml = blocks
    .map((b) => {
      const top = Math.max(0, (b.start - gridStartMin) * PX_PER_MIN);
      const height = Math.max(22, (b.end - b.start) * PX_PER_MIN);

      if (b.type === 'ship' || b.type === 'buffer') {
        return `
          <div class="absolute left-12 right-1 rounded-md px-2.5 py-1 text-[11px] border ${
            b.type === 'buffer'
              ? 'bg-slate-100 border-slate-300 border-dashed text-slate-700'
              : 'bg-navy/10 border-navy/25 text-navy'
          } overflow-hidden" style="top:${top}px; height:${height}px;">
            <div class="font-bold truncate leading-tight">${b.title}</div>
            ${height >= 36 ? `<div class="text-[10px] opacity-75 truncate">${b.sub}</div>` : ''}
          </div>
        `;
      }

      if (b.type === 'transit') {
        const tIdx = currentDayTransitBlocks.length;
        currentDayTransitBlocks.push(b);
        return `
          <button type="button" onclick="window.app.openTransitBlock(${tIdx})"
            class="absolute left-12 right-1 rounded px-2 flex items-center justify-between gap-1.5 text-left text-[11px] font-medium text-slate-600 bg-slate-50 hover:bg-slate-100 hover:border-navy/40 border border-slate-200/90 transition cursor-pointer"
            style="top:${top}px; height:${Math.max(22, height)}px;" title="Tap for transit & safety guide">
            <span class="truncate">${b.title}</span>
            <span class="text-slate-400 hover:text-navy shrink-0 text-xs" aria-hidden="true">ⓘ</span>
          </button>
        `;
      }

      const canReorder = !state.recommendedOrder;
      const isFixed = b.stop.overlapType === 'fixed';
      return `
        <div class="absolute left-12 right-1 rounded-lg px-2.5 py-1.5 border-l-4 ${
          isFixed ? 'bg-terracotta-soft border-terracotta' : 'bg-amber-50/70 border-amber-500'
        } border border-slate-200 shadow-xs overflow-hidden flex items-start justify-between gap-1.5 z-10 cursor-pointer hover:shadow-sm transition"
          style="top:${top}px; height:${Math.max(46, height)}px;"
          onclick="window.app.openStopAndFocus('${day.id}', '${b.stop.id}')">
          <div class="min-w-0">
            <div class="text-[10px] font-bold text-terracotta leading-tight">
              ${formatMinToTime(b.start)}–${formatMinToTime(b.end)} · ${isFixed ? 'Fixed' : 'Flexible'}
            </div>
            <div class="text-xs font-bold text-navy truncate leading-snug">${b.index + 1}. ${b.title}</div>
            ${height >= 58 ? `<div class="text-[10px] text-slate-500 truncate">${b.sub}</div>` : ''}
          </div>
          <div class="flex items-center gap-1 shrink-0" onclick="event.stopPropagation()">
            ${
              canReorder
                ? `
              <button type="button" onclick="window.app.moveStop('${day.id}', ${b.index}, -1)" ${
                b.index === 0 ? 'disabled' : ''
              } class="w-7 h-7 rounded-md bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 disabled:opacity-30 text-xs font-bold" title="Move Up">↑</button>
              <button type="button" onclick="window.app.moveStop('${day.id}', ${b.index}, 1)" ${
                b.index === b.totalStops - 1 ? 'disabled' : ''
              } class="w-7 h-7 rounded-md bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 disabled:opacity-30 text-xs font-bold" title="Move Down">↓</button>
            `
                : ''
            }
            <button type="button" onclick="window.app.toggleStop('${day.id}', '${b.stop.id}')" class="w-7 h-7 rounded-md bg-white border border-slate-200 text-slate-500 hover:text-red-600 text-sm font-bold leading-none" title="Remove">×</button>
          </div>
        </div>
      `;
    })
    .join('');

  const overlapsHtml = overlaps
    .map((ov) => {
      const top = Math.max(0, (ov.start - gridStartMin) * PX_PER_MIN);
      const height = Math.max(22, (ov.end - ov.start) * PX_PER_MIN);
      return `
        <div class="absolute left-12 right-1 rounded-md overlap-stripe z-20 pointer-events-none flex items-center justify-center px-2"
          style="top:${top}px; height:${height}px;">
          <span class="bg-red-600 text-white text-[10px] font-bold px-2 py-0.5 rounded shadow-xs truncate">
            ${ov.label}
          </span>
        </div>
      `;
    })
    .join('');

  const bodyEl = document.getElementById('timeline-body');
  if (bodyEl) {
    bodyEl.innerHTML = `
      <div class="relative w-full" style="height:${totalHeight + 20}px;">
        ${hourLinesHtml}
        ${blocksHtml}
        ${overlapsHtml}
      </div>
    `;
  }

  const sc = day.scorecard;
  const dayCost = stops.reduce((sum, s) => sum + s.priceEur, 0);
  document.getElementById('score-price-text').textContent = `Price Tier: ${sc.price}`;
  document.getElementById('score-safety').textContent = `${sc.safety}/5`;
  document.getElementById('bar-safety').style.width = `${(sc.safety / 5) * 100}%`;
  document.getElementById('score-english').textContent = `${sc.english}/5`;
  document.getElementById('bar-english').style.width = `${(sc.english / 5) * 100}%`;
  document.getElementById('score-transit').textContent = `${sc.transit}/5`;
  document.getElementById('bar-transit').style.width = `${(sc.transit / 5) * 100}%`;
  document.getElementById('score-day-cost').textContent = `€${dayCost}`;
  document.getElementById('score-transit-note').textContent = day.portTransitNote;
}

function renderStopsList(day, selectedIds) {
  const { blocks, dockMin, departMin } = buildCalendarSchedule(day, state.selections, state.recommendedOrder);
  const allAboardMin = parseTimeToMin(day.allAboard);
  const totalSpan = Math.max(60, departMin - dockMin);
  const scheduledStops = blocks.filter((b) => b.type === 'stop');

  const pct = (min) => Math.max(0, Math.min(100, ((min - dockMin) / totalSpan) * 100));
  const allAboardPct = pct(allAboardMin);
  const midHourMin = Math.round((dockMin + departMin) / 120) * 60;
  const lateHourMin = allAboardMin - 60;

  return `
    <div class="space-y-3.5">
      ${day.stops
        .map((stop) => {
          const isAdded = selectedIds.has(stop.id);
          const thumb = getPrimaryStopPhoto(stop);
          const photoCount = wikiPhotoCache[stop.id]?.length || 1;
          const ratingInfo = STOP_RATINGS[stop.id] || { stars: '4.7', count: '1.2k' };
          const isFixed = stop.overlapType === 'fixed';

          const placed = scheduledStops.find((b) => b.stop.id === stop.id);
          const evStart = placed ? placed.start : stop.preferredStartMin;
          const evEnd = placed ? placed.end : stop.preferredStartMin + stop.durationMin;

          const cardOverlaps = [];
          scheduledStops.forEach((other) => {
            if (other.stop.id === stop.id) return;
            const ovStart = Math.max(evStart, other.start);
            const ovEnd = Math.min(evEnd, other.end);
            if (ovStart < ovEnd) {
              const isHard = isFixed && other.stop.overlapType === 'fixed';
              cardOverlaps.push({
                start: ovStart,
                end: ovEnd,
                severity: isHard ? 'hard' : 'soft',
                otherName: other.stop.name
              });
            }
          });

          const openStartPct = stop.openWindow ? pct(stop.openWindow[0]) : 0;
          const openEndPct = stop.openWindow ? pct(stop.openWindow[1]) : 100;
          const evStartPct = pct(evStart);
          const evWidthPct = Math.max(3, pct(evEnd) - evStartPct);

          return `
            <article onclick="window.app.openStopAndFocus('${day.id}', '${stop.id}')"
              class="bg-white rounded-xl border ${
                isAdded ? 'border-terracotta ring-1 ring-terracotta/20' : 'border-slate-200 hover:border-navy/40'
              } p-4 shadow-sm transition cursor-pointer">
              <div class="flex flex-col sm:flex-row gap-3.5 sm:gap-4">
                <div class="relative w-full sm:w-[128px] h-44 sm:h-[116px] rounded-lg overflow-hidden bg-slate-100 shrink-0">
                  <img id="card-img-${stop.id}" src="${thumb}" data-fallback="${stop.fallbackImg}" alt="${stop.name}" onerror="window.handleImgError(this)"
                    class="w-full h-full object-cover object-center" loading="lazy" />
                  <span id="card-photo-count-${stop.id}" class="${
                    photoCount > 1 ? '' : 'hidden'
                  } absolute bottom-1.5 right-1.5 bg-slate-900/75 text-white text-[10px] font-semibold px-1.5 py-0.5 rounded">
                    📷 ${photoCount}
                  </span>
                </div>

                <div class="flex-1 min-w-0 flex flex-col justify-between">
                  <div>
                    <div class="flex items-start justify-between gap-2.5">
                      <div class="min-w-0">
                        <div class="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <h3 class="font-serif text-base sm:text-lg font-bold text-navy leading-snug">${stop.name}</h3>
                          <span class="inline-flex items-center gap-0.5 text-xs font-bold text-amber-600 shrink-0">
                            ★ ${ratingInfo.stars} <span class="font-normal text-slate-400">(${ratingInfo.count})</span>
                          </span>
                        </div>
                        <div class="text-xs text-slate-500 mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                          <span class="font-semibold text-slate-700">${stop.category}</span>
                          <span>·</span>
                          <span>${formatTransitDuration(stop.durationMin)}</span>
                          <span>·</span>
                          <span class="${isFixed ? 'text-navy font-semibold' : 'text-teal-700 font-medium'}">${
                            isFixed ? 'Fixed time' : 'Flexible'
                          }</span>
                        </div>
                        <div class="text-[11px] text-slate-500 mt-0.5">${stop.dayOfWeekNote}</div>
                      </div>

                      <div class="flex flex-col sm:flex-row items-end sm:items-center gap-1.5 sm:gap-2.5 shrink-0">
                        <span class="text-sm font-bold text-navy">${stop.priceEur === 0 ? 'Free' : '€' + stop.priceEur}</span>
                        <button type="button" onclick="event.stopPropagation(); window.app.toggleStop('${day.id}', '${stop.id}')"
                          class="px-3.5 py-2 rounded-lg text-xs font-semibold transition min-h-[36px] ${
                            isAdded ? 'bg-terracotta text-white hover:bg-terracotta-dark' : 'bg-navy text-white hover:bg-navy-dark'
                          }">
                          ${isAdded ? '✓ Added' : '+ Add'}
                        </button>
                      </div>
                    </div>

                    <p class="text-xs sm:text-sm text-slate-600 mt-2 line-clamp-2 leading-relaxed">${stop.summary}</p>
                  </div>
                </div>
              </div>

              <!-- Mini Day Timeline Bar -->
              <div class="mt-3.5 pt-3 border-t border-slate-100">
                <div class="flex items-center justify-between text-[11px] mb-1.5 gap-2">
                  <span class="font-medium text-slate-600 truncate">
                    ${isAdded ? 'Scheduled' : 'Recommended'}: <strong class="text-navy">${formatMinToTime(evStart)}–${formatMinToTime(evEnd)}</strong>
                  </span>
                  ${
                    cardOverlaps.length > 0
                      ? `
                    <span class="font-semibold shrink-0 ${cardOverlaps.some((o) => o.severity === 'hard') ? 'text-red-600' : 'text-orange-600'}">
                      ⚠ Overlaps ${formatMinToTime(cardOverlaps[0].start)}–${formatMinToTime(cardOverlaps[0].end)}
                    </span>
                  `
                      : `
                    <span class="text-slate-400 shrink-0 truncate max-w-[48%]">${stop.bestTimeLabel}</span>
                  `
                  }
                </div>

                <div class="relative h-2.5 bg-slate-100 rounded-full overflow-hidden">
                  <div class="absolute top-0 bottom-0 bg-slate-200/90 rounded-full"
                    style="left:${openStartPct}%; width:${Math.max(2, openEndPct - openStartPct)}%;"></div>
                  <div class="absolute top-0 bottom-0 rounded-full ${isFixed ? 'bg-navy' : 'bg-teal-600'}"
                    style="left:${evStartPct}%; width:${evWidthPct}%;"></div>
                  ${cardOverlaps
                    .map((ov) => {
                      const ovLeft = pct(ov.start);
                      const ovWidth = Math.max(2, pct(ov.end) - ovLeft);
                      return `<div class="absolute top-0 bottom-0 rounded-full z-10 ${
                        ov.severity === 'hard' ? 'card-overlap-hard' : 'card-overlap-soft'
                      }" style="left:${ovLeft}%; width:${ovWidth}%;"></div>`;
                    })
                    .join('')}
                  <div class="absolute top-0 bottom-0 w-0.5 bg-terracotta z-20" style="left:${allAboardPct}%;" title="All Aboard ${day.allAboard}"></div>
                </div>

                <div class="relative h-3.5 mt-1 text-[10px] text-slate-400 select-none">
                  <span class="absolute left-0">${day.dockTime}</span>
                  <span class="absolute -translate-x-1/2" style="left:${pct(midHourMin)}%;">${formatMinToTime(midHourMin)}</span>
                  <span class="absolute -translate-x-1/2 hidden sm:inline" style="left:${pct(lateHourMin)}%;">${formatMinToTime(lateHourMin)}</span>
                  <span class="absolute -translate-x-1/2 text-terracotta font-semibold" style="left:${allAboardPct}%;">All Aboard</span>
                  <span class="absolute right-0">${day.departTime}</span>
                </div>
              </div>
            </article>
          `;
        })
        .join('')}
    </div>
  `;
}

function formatTipTextWithClickableLocations(text) {
  return text.replace(/\{loc:([^,]+),([^,]+),([^}]+)\}/g, (_, lat, lng, label) => {
    const safeLabel = label.replace(/'/g, "\\'");
    return `<button type="button" class="tip-loc-btn" onclick="window.app.focusLocation(${lat}, ${lng}, 15, '${safeLabel}')">📍 ${label}</button>`;
  });
}

function renderCityTips(day) {
  const guide = PORT_TRANSIT_GUIDES[day.id];
  return `
    <div class="space-y-4">
      <!-- Offline Taxi & Terminal Quick Card -->
      <div class="bg-navy text-white rounded-xl p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div class="space-y-1">
          <div class="text-[11px] uppercase tracking-wider text-slate-300 font-semibold">Cruise Terminal · Offline Quick Card</div>
          <div class="font-serif text-lg font-bold">${day.terminalName}</div>
          <div class="text-xs text-slate-200">${day.terminalAddress}</div>
        </div>
        <div class="flex flex-wrap gap-2 shrink-0">
          <button type="button" onclick="window.app.openTaxiCardModal('${day.id}')"
            class="px-3.5 py-2.5 rounded-lg bg-terracotta hover:bg-terracotta-dark text-white text-xs font-semibold transition">
            🚕 Show Taxi Driver Card
          </button>
          <button type="button" onclick="window.app.copyAddress('${day.terminalAddress.replace(/'/g, "\\'")}')"
            class="px-3.5 py-2.5 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs font-semibold transition">
            📋 Copy Address
          </button>
        </div>
      </div>

      ${
        guide
          ? `
        <div class="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-3">
          <h3 class="font-serif text-lg font-bold text-navy">Port Transit &amp; Solo Safety Guide</h3>
          <div class="bg-alabaster rounded-xl p-3.5 border border-slate-200">
            <div class="text-[11px] font-bold uppercase tracking-wider text-navy mb-1">How to Call a Taxi / Book Transit</div>
            <p class="text-xs sm:text-sm text-slate-700 leading-relaxed">${guide.howToBook}</p>
          </div>
          <div class="bg-amber-50/70 rounded-xl p-3.5 border border-amber-200/80">
            <div class="text-[11px] font-bold uppercase tracking-wider text-amber-900 mb-1">Solo Female &amp; Practical Safety</div>
            <p class="text-xs sm:text-sm text-amber-950/90 leading-relaxed">${guide.safety}</p>
          </div>
        </div>
      `
          : ''
      }

      <div class="bg-white rounded-xl border border-slate-200 p-5 sm:p-6 shadow-sm space-y-5">
        <div>
          <h3 class="font-serif text-xl font-bold text-navy">First-Timer Tips &amp; Tricks for ${day.shortName}</h3>
          <p class="text-xs text-slate-500 mt-0.5">Tap any underlined 📍 location to jump straight to it on the map.</p>
        </div>
        <div class="divide-y divide-slate-100 space-y-4">
          ${day.tips
            .map(
              (tip, idx) => `
            <div class="${idx > 0 ? 'pt-4' : ''}">
              <h4 class="text-sm font-bold text-navy mb-1">${tip.title}</h4>
              <p class="text-sm text-slate-600 leading-relaxed">${formatTipTextWithClickableLocations(tip.text)}</p>
            </div>
          `
            )
            .join('')}
        </div>
      </div>
    </div>
  `;
}

function renderRightColumn() {
  const container = document.getElementById('right-content');
  if (!container) return;

  // OFFLINE & PDF HUB
  if (state.activeTab === 'offline' || (isMobileViewport() && state.mobilePane === 'offline')) {
    container.innerHTML = renderOfflineHubHtml({
      isOnline: navigator.onLine,
      tileCacheStatus
    });
    return;
  }

  // TOTAL TRIP TAB
  if (state.activeTab === 'total') {
    container.innerHTML = `
      <div class="bg-white rounded-xl border border-slate-200 p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 class="font-serif text-2xl font-bold text-navy">Total Trip Overview (Dec 10–17)</h2>
          <p class="text-sm text-slate-500 mt-1">Tap any port or stop to view it on the map, or download the complete offline PDF pack.</p>
        </div>
        <button type="button" onclick="window.app.openOfflineHub()"
          class="px-4 py-2.5 rounded-lg bg-terracotta hover:bg-terracotta-dark text-white text-xs font-semibold transition shrink-0">
          📥 Download Offline PDFs
        </button>
      </div>
      <div class="space-y-4">
        ${CRUISE_DAYS.map((day) => {
          if (!day.isPort) {
            return `
              <div class="bg-white rounded-xl border border-slate-200 p-4 flex items-center justify-between gap-4 cursor-pointer hover:border-navy/40 transition"
                onclick="window.app.focusLocation(${day.coords[0]}, ${day.coords[1]}, 7, '${day.title.replace(/'/g, "\\'")}')">
                <div>
                  <div class="text-xs font-semibold text-slate-400">${day.dateLabel} · ${day.portHours}</div>
                  <h3 class="font-serif text-base font-bold text-navy mt-0.5">${day.title}</h3>
                  <p class="text-xs text-slate-500 mt-0.5">No city exploration scheduled.</p>
                </div>
                <button type="button" onclick="event.stopPropagation(); window.app.selectTab('${day.id}')" class="text-xs font-semibold text-navy hover:underline shrink-0 py-2 px-2">Details →</button>
              </div>
            `;
          }
          const stops = getOrderedStopsForDay(day, state.selections, state.recommendedOrder);
          const dayCost = stops.reduce((s, x) => s + x.priceEur, 0);
          return `
            <div class="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-3">
              <div class="flex flex-wrap items-start justify-between gap-2 pb-3 border-b border-slate-100">
                <div class="cursor-pointer" onclick="window.app.focusLocation(${day.coords[0]}, ${day.coords[1]}, 12, '${day.title.replace(/'/g, "\\'")}')">
                  <div class="text-xs font-semibold text-terracotta">${day.dateLabel} · ${day.portHours}</div>
                  <h3 class="font-serif text-xl font-bold text-navy hover:underline">${day.title}</h3>
                  <div class="text-xs text-slate-500 mt-0.5">${stops.length} selected stop${stops.length === 1 ? '' : 's'} · €${dayCost} est.</div>
                </div>
                <div class="flex items-center gap-2">
                  <a href="./pdfs/${day.pdfFile}" download="${day.pdfFile}"
                    class="px-3 py-1.5 rounded-lg bg-alabaster border border-slate-200 text-xs font-semibold text-navy hover:border-navy transition">
                    ⬇ PDF
                  </a>
                  <button type="button" onclick="window.app.selectTab('${day.id}')" class="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-navy hover:bg-alabaster transition">
                    Plan Day →
                  </button>
                </div>
              </div>

              ${
                stops.length === 0
                  ? `<p class="text-xs text-slate-400 italic">No stops selected yet for ${day.shortName}.</p>`
                  : `
                <div class="divide-y divide-slate-100">
                  ${stops
                    .map(
                      (s, idx) => `
                    <div class="py-2.5 flex items-center justify-between gap-3 hover:bg-alabaster -mx-2 px-2 rounded-lg cursor-pointer transition"
                      onclick="window.app.focusLocation(${s.lat}, ${s.lng}, 15, '${s.name.replace(/'/g, "\\'")}')">
                      <div class="flex items-center gap-3 min-w-0">
                        <span class="w-6 h-6 rounded-full bg-terracotta text-white text-xs font-bold flex items-center justify-center shrink-0">${idx + 1}</span>
                        <div class="min-w-0">
                          <div class="text-sm font-semibold text-navy truncate">${s.name}</div>
                          <div class="text-xs text-slate-500">${s.durationMin}m · ${s.priceEur === 0 ? 'Free' : '€' + s.priceEur} · ${s.bestTimeLabel}</div>
                        </div>
                      </div>
                      <span class="text-xs text-slate-400 shrink-0">Map ↗</span>
                    </div>
                  `
                    )
                    .join('')}
                </div>
              `
              }
            </div>
          `;
        }).join('')}
      </div>
    `;
    return;
  }

  // SHIP / TRAVEL DAY
  const day = CRUISE_DAYS.find((d) => d.id === state.activeTab);
  if (!day) return;
  if (!day.isPort) {
    container.innerHTML = `
      <div class="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4">
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div class="text-xs font-semibold uppercase tracking-wider text-slate-400">${day.dateLabel} · ${day.portHours}</div>
            <h2 class="font-serif text-2xl font-bold text-navy mt-1">${day.title}</h2>
          </div>
          <a href="./pdfs/${day.pdfFile}" download="${day.pdfFile}"
            class="px-3.5 py-2 rounded-lg bg-navy hover:bg-navy-dark text-white text-xs font-semibold transition">
            ⬇ Day PDF
          </a>
        </div>
        <p class="text-sm text-slate-600 leading-relaxed">${day.summary}</p>
        <div class="border-t border-slate-100 pt-4 space-y-2.5">
          <h3 class="text-xs font-bold uppercase tracking-wider text-navy">Cruise Logistics</h3>
          ${day.notes
            .map(
              (n) => `
            <p class="text-sm text-slate-600 flex items-start gap-2.5 leading-relaxed">
              <span class="text-terracotta font-bold">•</span>
              <span>${n}</span>
            </p>
          `
            )
            .join('')}
        </div>
      </div>
    `;
    return;
  }

  // PORT DAY VIEW
  const selectedIds = new Set(state.selections[day.id] || []);
  const showTips = isMobileViewport() ? state.mobilePane === 'tips' : state.portSubTab === 'tips';

  container.innerHTML = `
    <div class="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 shadow-sm space-y-3">
      <div class="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div class="text-xs font-semibold text-terracotta">${day.dateLabel} · Port ${day.portHours} · All Aboard ${day.allAboard}</div>
          <h2 class="font-serif text-2xl sm:text-3xl font-bold text-navy mt-0.5">${day.title}</h2>
        </div>
        <div class="hidden lg:flex bg-alabaster p-1 rounded-lg border border-slate-200 text-xs font-semibold">
          <button type="button" onclick="window.app.setPortSubTab('stops')" class="px-3.5 py-1.5 rounded-md transition ${
            state.portSubTab === 'stops' ? 'bg-white text-navy shadow-xs' : 'text-slate-500 hover:text-navy'
          }">
            Excursions &amp; Stops
          </button>
          <button type="button" onclick="window.app.setPortSubTab('tips')" class="px-3.5 py-1.5 rounded-md transition ${
            state.portSubTab === 'tips' ? 'bg-white text-navy shadow-xs' : 'text-slate-500 hover:text-navy'
          }">
            First-Timer City Tips
          </button>
        </div>
      </div>

      <!-- Quick Action Strip (Day PDF + Taxi Card) -->
      <div class="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-100">
        <a href="./pdfs/${day.pdfFile}" download="${day.pdfFile}"
          class="px-3 py-2 rounded-lg bg-navy hover:bg-navy-dark text-white text-xs font-semibold transition inline-flex items-center gap-1.5">
          <span>⬇ ${day.shortName} Offline PDF</span>
        </a>
        <button type="button" onclick="window.app.openTaxiCardModal('${day.id}')"
          class="px-3 py-2 rounded-lg bg-terracotta-soft border border-terracotta/30 text-navy hover:bg-terracotta/15 text-xs font-semibold transition inline-flex items-center gap-1.5">
          <span>🚕 Taxi Driver Card</span>
        </button>
      </div>
    </div>

    ${showTips ? renderCityTips(day) : renderStopsList(day, selectedIds)}
  `;
}

function openPrintModal() {
  let grandTotal = 0;
  const html = CRUISE_DAYS.map((day) => {
    if (!day.isPort) {
      return `
        <div class="border-l-2 border-slate-300 pl-4 py-1">
          <div class="text-xs font-semibold text-slate-400">${day.dateLabel} · ${day.portHours}</div>
          <h3 class="font-serif text-base font-bold text-slate-700">${day.title}</h3>
          <p class="text-xs text-slate-400">No city exploration scheduled.</p>
        </div>
      `;
    }
    const { blocks, stops } = buildCalendarSchedule(day, state.selections, state.recommendedOrder);
    const dayTotal = stops.reduce((s, x) => s + x.priceEur, 0);
    grandTotal += dayTotal;

    return `
      <div class="space-y-2 break-inside-avoid">
        <div class="flex items-center justify-between border-b border-slate-200 pb-1.5">
          <div>
            <div class="text-xs font-semibold text-terracotta">${day.dateLabel} · Port ${day.portHours} · All Aboard ${day.allAboard}</div>
            <h3 class="font-serif text-lg font-bold text-navy">${day.title}</h3>
          </div>
          <span class="text-sm font-bold text-navy">€${dayTotal}</span>
        </div>
        <div class="space-y-1.5">
          ${blocks
            .map((b) => {
              const timeStr = `${formatMinToTime(b.start)}–${formatMinToTime(b.end)}`;
              if (b.type === 'stop') {
                return `
                  <div class="flex items-center justify-between gap-3 p-2.5 rounded-lg bg-white border border-slate-200 border-l-4 border-l-terracotta">
                    <div class="flex items-baseline gap-3 min-w-0">
                      <span class="text-xs font-bold text-navy w-24 shrink-0">${timeStr}</span>
                      <div class="min-w-0">
                        <div class="text-sm font-bold text-slate-900">${b.index + 1}. ${b.title}</div>
                        <div class="text-xs text-slate-500">${b.stop.address}</div>
                      </div>
                    </div>
                    <span class="text-xs font-bold text-navy shrink-0">${b.stop.priceEur === 0 ? 'Free' : '€' + b.stop.priceEur}</span>
                  </div>
                `;
              }
              return `
                <div class="flex items-center gap-3 px-2.5 py-1.5 rounded bg-[#f8fafc] border border-dashed border-slate-200 text-[#64748b] text-xs">
                  <span class="w-24 shrink-0 font-medium">${timeStr}</span>
                  <span>${b.title} <span class="opacity-80">· ${b.sub}</span></span>
                </div>
              `;
            })
            .join('')}
        </div>
      </div>
    `;
  }).join('');

  document.getElementById('print-modal-body').innerHTML = `
    <div class="bg-alabaster rounded-xl p-4 border border-slate-200 flex flex-wrap items-center justify-between gap-3">
      <div>
        <div class="text-xs uppercase tracking-wider text-slate-500 font-semibold">Total Estimated Excursion Budget</div>
        <div class="text-2xl font-bold text-navy">€${grandTotal.toLocaleString()}</div>
      </div>
      <div class="text-xs text-slate-500 max-w-xs sm:text-right">
        Need embedded port maps, stop photos, and all city tips? Download the pre-generated Day PDFs from the Offline tab.
      </div>
    </div>
    <div class="space-y-6">${html}</div>
  `;
  document.getElementById('print-modal')?.classList.remove('hidden');
}

function closePrintModal() {
  document.getElementById('print-modal')?.classList.add('hidden');
}

function renderAll() {
  updateOnlineIndicator();
  renderHeaderBudget();
  renderNavTabs();
  renderMobileBottomNav();
  applyResponsiveVisibility();
  renderLeftColumn();
  renderRightColumn();
  if (state.activeTab !== 'offline') {
    renderMap();
  }
}

window.app = {
  selectTab(tabId) {
    state.activeTab = tabId;
    state.portSubTab = 'stops';
    if (tabId === 'offline') {
      state.mobilePane = 'offline';
    } else if (state.mobilePane === 'offline' || state.mobilePane === 'schedule' || state.mobilePane === 'tips') {
      state.mobilePane = 'stops';
    }
    saveState();
    renderAll();
    invalidateMapSize();
    window.scrollTo({ top: 0, behavior: 'instant' });
  },

  openOfflineHub() {
    if (isMobileViewport()) {
      state.mobilePane = 'offline';
      renderMobileBottomNav();
      applyResponsiveVisibility();
      renderRightColumn();
      window.scrollTo({ top: 0, behavior: 'instant' });
    } else {
      window.app.selectTab('offline');
    }
  },

  setMobilePane(pane) {
    if (state.activeTab === 'offline' && pane !== 'offline') {
      state.activeTab = 'dec13';
    }
    state.mobilePane = pane;
    if (pane === 'tips') state.portSubTab = 'tips';
    if (pane === 'stops') state.portSubTab = 'stops';
    renderMobileBottomNav();
    applyResponsiveVisibility();
    renderRightColumn();
    if (pane === 'map') {
      renderMap();
      invalidateMapSize();
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
  },

  setPortSubTab(sub) {
    state.portSubTab = sub;
    renderRightColumn();
  },

  toggleStop(dayId, stopId) {
    const list = state.selections[dayId] || [];
    const idx = list.indexOf(stopId);
    if (idx >= 0) {
      list.splice(idx, 1);
      showToast('Removed from your day');
    } else {
      list.push(stopId);
      showToast('Added to your day ✓');
    }
    state.selections[dayId] = list;
    saveState();
    renderAll();
  },

  toggleRecommendedOrder() {
    const el = document.getElementById('recommended-toggle');
    state.recommendedOrder = Boolean(el?.checked);
    saveState();
    renderLeftColumn();
    renderMap();
  },

  moveStop(dayId, index, delta) {
    const list = state.selections[dayId] || [];
    const target = index + delta;
    if (target < 0 || target >= list.length) return;
    [list[index], list[target]] = [list[target], list[index]];
    state.selections[dayId] = list;
    saveState();
    renderLeftColumn();
    renderMap();
  },

  openStopAndFocus(dayId, stopId) {
    const day = CRUISE_DAYS.find((d) => d.id === dayId);
    const stop = day?.stops.find((s) => s.id === stopId);
    if (!stop) return;
    if (!isMobileViewport()) {
      pulseStopMarker(stop);
    }
    openDetailModal(dayId, stopId);
  },

  showStopOnMap(dayId, stopId) {
    const day = CRUISE_DAYS.find((d) => d.id === dayId);
    const stop = day?.stops.find((s) => s.id === stopId);
    if (!stop) return;
    closeDetailModal();
    if (isMobileViewport()) {
      state.mobilePane = 'map';
      renderMobileBottomNav();
      applyResponsiveVisibility();
      renderMap();
      setTimeout(() => pulseStopMarker(stop), 180);
    } else {
      pulseStopMarker(stop);
    }
  },

  focusLocation(lat, lng, zoom = 15, label = '') {
    if (isMobileViewport()) {
      state.mobilePane = 'map';
      renderMobileBottomNav();
      applyResponsiveVisibility();
      renderMap();
      setTimeout(() => focusMapOn(lat, lng, zoom, label), 180);
    } else {
      focusMapOn(lat, lng, zoom, label);
    }
  },

  resetMapView() {
    renderMap();
  },

  setTileLayer(style) {
    setTileLayer(style, true);
  },

  openDetailModal,
  closeDetailModal,
  setModalPhoto,
  openPhotoLightbox,
  closePhotoLightbox,
  stepLightboxPhoto,
  openTransitBlock(idx) {
    openTransitModal(currentDayTransitBlocks[idx]);
  },
  closeTransitModal,
  openTaxiCardModal,
  closeTaxiCardModal,
  copyAddress: copyAddressToClipboard,
  openPrintModal,
  closePrintModal,

  async runTilePrecache() {
    const btn = document.getElementById('precache-tiles-btn');
    const prog = document.getElementById('tile-cache-progress');
    if (btn) btn.disabled = true;
    try {
      const result = await precacheOfflineMapTiles((done, total) => {
        const pct = Math.round((done / total) * 100);
        tileCacheStatus = `Caching port map tiles: ${done}/${total} (${pct}%)…`;
        if (prog) prog.textContent = tileCacheStatus;
      });
      tileCacheStatus = `✓ Cached ${result.cached} of ${result.total} port map tiles for offline viewing!`;
      if (prog) prog.textContent = tileCacheStatus;
      showToast('Offline port map tiles saved!');
    } catch (err) {
      tileCacheStatus = `Could not cache tiles: ${err.message}`;
      if (prog) prog.textContent = tileCacheStatus;
    } finally {
      if (btn) btn.disabled = !navigator.onLine;
    }
  },

  resetDefaults() {
    resetSelectionsToDefault();
    renderAll();
    showToast('Restored recommended itinerary');
  }
};

window.addEventListener('DOMContentLoaded', () => {
  initMap();
  initLightboxGestures();
  renderAll();
});

window.addEventListener('online', () => {
  updateOnlineIndicator();
  if (state.activeTab === 'offline' || state.mobilePane === 'offline') renderRightColumn();
});

window.addEventListener('offline', () => {
  updateOnlineIndicator();
  showToast('Offline Mode — local guide & PDFs ready');
  if (state.activeTab === 'offline' || state.mobilePane === 'offline') renderRightColumn();
});

let resizeTimer;
window.addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    applyResponsiveVisibility();
    renderRightColumn();
    invalidateMapSize();
  }, 150);
});
