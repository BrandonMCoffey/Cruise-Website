import fs from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'playwright';
import { CRUISE_DAYS } from '../src/data/cruiseDays.js';
import { DEFAULT_SELECTIONS, FULL_TRIP_PDF, STOP_RATINGS } from '../src/data/stopRatings.js';
import { PORT_TRANSIT_GUIDES } from '../src/data/transitGuides.js';
import {
  buildCalendarSchedule,
  formatMinToTime,
  formatTransitDuration,
  getOrderedStopsForDay
} from '../src/modules/scheduler.js';
import { generateAllPdfsWithPdfKit } from './pdfkit-fallback.mjs';

const STOPS_DIR = path.resolve('public/images/stops');
const PDFS_DIR = path.resolve('public/pdfs');

await fs.mkdir(PDFS_DIR, { recursive: true });

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function gmapsSearchUrl(query) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

function gmapsCoordsUrl(lat, lng) {
  return `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
}

function gmapsDirUrl(fromCoords, toCoords, mode = 'transit') {
  const travelMode = mode === 'walk' ? 'walking' : mode === 'taxi' ? 'driving' : 'transit';
  return `https://www.google.com/maps/dir/?api=1&origin=${fromCoords[0]},${fromCoords[1]}&destination=${toCoords[0]},${toCoords[1]}&travelmode=${travelMode}`;
}

function gmapsFullDayRouteUrl(day, orderedStops) {
  const origin = `${day.coords[0]},${day.coords[1]}`;
  if (!orderedStops.length) return gmapsCoordsUrl(day.coords[0], day.coords[1]);
  const waypoints = orderedStops.map((s) => `${s.lat},${s.lng}`).join('|');
  return `https://www.google.com/maps/dir/?api=1&origin=${origin}&destination=${origin}&waypoints=${encodeURIComponent(waypoints)}&travelmode=transit`;
}

function formatTipLinksHtml(text = '') {
  return text.replace(/\{loc:([^,]+),([^,]+),([^}]+)\}/g, (_, lat, lng, label) => {
    const url = gmapsCoordsUrl(lat.trim(), lng.trim());
    return `<a class="tip-link" href="${url}">📍 ${escapeHtml(label)} ↗</a>`;
  });
}

async function fileToDataUri(filePath, mime = 'image/jpeg') {
  try {
    const buf = await fs.readFile(filePath);
    if (buf.length < 1000) return null;
    return `data:${mime};base64,${buf.toString('base64')}`;
  } catch {
    return null;
  }
}

function makeStopSvgDataUri(label, category) {
  const safeLabel = escapeHtml((label || 'Mediterranean').slice(0, 28));
  const safeCat = escapeHtml((category || 'Port Stop').slice(0, 24));
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="300" viewBox="0 0 480 300">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#0f2a44"/>
        <stop offset="100%" stop-color="#254c73"/>
      </linearGradient>
    </defs>
    <rect width="480" height="300" fill="url(#g)"/>
    <path d="M0 235 Q120 200 240 230 T480 220 L480 300 L0 300 Z" fill="#d95d39" opacity="0.32"/>
    <text x="240" y="136" fill="#ffffff" font-family="Georgia,serif" font-size="19" font-weight="700" text-anchor="middle">${safeLabel}</text>
    <text x="240" y="166" fill="#cbd5e1" font-family="sans-serif" font-size="13" text-anchor="middle">${safeCat}</text>
  </svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
}

function pdfStyles() {
  return `
    @page { size: A4; margin: 16mm 15mm 18mm 15mm; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      color: #0f172a;
      background: #ffffff;
      font-size: 10.2pt;
      line-height: 1.55;
    }
    a { color: #1d4ed8; text-decoration: underline; }
    .day-section { page-break-after: always; }
    .day-section:last-child { page-break-after: auto; }

    .hero-banner {
      background: #0f2a44;
      color: #ffffff;
      border-radius: 12px;
      padding: 20px 24px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 18px;
      margin-bottom: 20px;
    }
    .hero-kicker { font-size: 8.5pt; text-transform: uppercase; letter-spacing: 0.08em; color: #f8b4a0; font-weight: 700; }
    .hero-title { font-family: Georgia, serif; font-size: 20pt; font-weight: 700; margin: 5px 0 4px; line-height: 1.18; }
    .hero-sub { font-size: 9.5pt; color: #cbd5e1; }
    .all-aboard-pill {
      background: #d95d39;
      color: #ffffff;
      border-radius: 10px;
      padding: 10px 16px;
      text-align: center;
      min-width: 132px;
      flex-shrink: 0;
    }
    .all-aboard-pill .lbl { font-size: 7.5pt; text-transform: uppercase; letter-spacing: 0.08em; font-weight: 700; opacity: 0.9; }
    .all-aboard-pill .time { font-size: 17pt; font-weight: 800; line-height: 1.2; }
    .all-aboard-pill .dep { font-size: 8pt; opacity: 0.9; }

    .card {
      border: 1px solid #cbd5e1;
      border-radius: 10px;
      padding: 14px 18px;
      background: #ffffff;
      break-inside: avoid;
      margin-bottom: 16px;
    }
    .card-alabaster { background: #f8f7f4; }
    .card-taxi { background: #fffbeb; border: 1.5px solid #f59e0b; }
    .card-title {
      font-size: 8.5pt;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: #0f2a44;
      margin-bottom: 8px;
    }
    .taxi-phrase { font-family: Georgia, serif; font-size: 12pt; font-weight: 700; color: #0f2a44; margin: 6px 0 10px; line-height: 1.35; }
    .small-meta { font-size: 9pt; color: #475569; line-height: 1.5; }

    .link-row {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      margin-top: 12px;
    }
    .link-pill {
      display: inline-block;
      padding: 5px 11px;
      border-radius: 7px;
      font-size: 8.8pt;
      font-weight: 700;
      text-decoration: none;
      border: 1px solid #bfdbfe;
      background: #eff6ff;
      color: #1d4ed8;
    }
    .link-pill-primary {
      background: #0f2a44;
      border-color: #0f2a44;
      color: #ffffff;
    }
    .link-pill-terra {
      background: #fdf0ec;
      border-color: #f4b7a4;
      color: #b84828;
    }

    .score-strip {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 12px;
      background: #f8f7f4;
      border: 1px solid #cbd5e1;
      border-radius: 10px;
      padding: 12px 16px;
      margin-bottom: 20px;
      break-inside: avoid;
    }
    .score-item { font-size: 8.8pt; }
    .score-bar-bg { height: 6px; background: #e2e8f0; border-radius: 99px; overflow: hidden; margin-top: 4px; }
    .score-bar-fill { height: 100%; border-radius: 99px; }

    .section-heading {
      font-family: Georgia, serif;
      font-size: 14.5pt;
      font-weight: 700;
      color: #0f2a44;
      border-bottom: 2px solid #0f2a44;
      padding-bottom: 6px;
      margin: 24px 0 14px;
      break-after: avoid;
    }

    .sched-list { display: flex; flex-direction: column; gap: 8px; margin-bottom: 20px; }
    .sched-stop {
      display: flex; justify-content: space-between; align-items: center; gap: 14px;
      padding: 10px 14px; border-radius: 8px; border: 1px solid #cbd5e1; border-left: 4px solid #d95d39;
      background: #ffffff; break-inside: avoid;
    }
    .sched-transit {
      display: flex; justify-content: space-between; align-items: center; gap: 12px;
      padding: 7px 14px; border-radius: 7px; background: #f8fafc; border: 1px dashed #cbd5e1;
      font-size: 9pt; color: #475569; break-inside: avoid;
    }
    .sched-time { font-weight: 700; color: #0f2a44; width: 90px; flex-shrink: 0; font-size: 9.2pt; }

    .stop-card {
      display: grid;
      grid-template-columns: 142px 1fr;
      gap: 16px;
      border: 1px solid #cbd5e1;
      border-radius: 10px;
      padding: 14px 16px;
      margin-bottom: 16px;
      break-inside: avoid;
      background: #ffffff;
    }
    .stop-card.recommended { border-left: 4.5px solid #d95d39; }
    .stop-photo {
      width: 142px; height: 112px; border-radius: 8px; object-fit: cover; border: 1px solid #e2e8f0;
    }
    .badge {
      display: inline-block; font-size: 7.8pt; font-weight: 700; padding: 2px 8px; border-radius: 99px;
      text-transform: uppercase; letter-spacing: 0.04em;
    }
    .badge-rec { background: #fdf0ec; color: #b84828; border: 1px solid #f4b7a4; }
    .badge-opt { background: #f1f5f9; color: #475569; border: 1px solid #cbd5e1; }
    .stop-name { font-family: Georgia, serif; font-size: 12pt; font-weight: 700; color: #0f2a44; margin: 5px 0 4px; }
    .stop-addr {
      font-size: 8.8pt; color: #1e293b; background: #f8fafc; padding: 6px 10px; border-radius: 7px;
      margin: 8px 0; border: 1px solid #e2e8f0;
    }
    .stop-notes {
      display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 9px;
      font-size: 8.8pt; background: #f8f7f4; padding: 8px 11px; border-radius: 7px;
    }

    .two-col { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-bottom: 16px; }

    .tip-item { padding: 11px 0; border-bottom: 1px solid #e2e8f0; break-inside: avoid; }
    .tip-item:last-child { border-bottom: none; }
    .tip-title { font-weight: 700; color: #0f2a44; font-size: 10pt; margin-bottom: 4px; }
    .tip-text { font-size: 9.4pt; color: #334155; line-height: 1.55; }
    .tip-link { color: #1d4ed8; font-weight: 700; text-decoration: underline; }

    .cover-box {
      background: #0f2a44; color: #ffffff; border-radius: 14px; padding: 28px 30px; margin-bottom: 22px;
    }
    .cover-box h1 { font-family: Georgia, serif; font-size: 26pt; margin: 8px 0; }
    .summary-table { width: 100%; border-collapse: collapse; font-size: 9.4pt; margin-top: 12px; }
    .summary-table th, .summary-table td { border: 1px solid #cbd5e1; padding: 10px 11px; text-align: left; }
    .summary-table th { background: #f8f7f4; color: #0f2a44; font-weight: 700; }
  `;
}

async function buildDayHtmlFragment(day) {
  if (!day.isPort) {
    return `
      <section class="day-section">
        <div class="hero-banner">
          <div>
            <div class="hero-kicker">MSC Sinfonia · ${escapeHtml(day.dateLabel)}</div>
            <div class="hero-title">${escapeHtml(day.title)}</div>
            <div class="hero-sub">${escapeHtml(day.portHours)}</div>
          </div>
          <div class="all-aboard-pill">
            <div class="lbl">Ship Day</div>
            <div class="time" style="font-size:13pt;">${escapeHtml(day.portHours)}</div>
          </div>
        </div>

        <div class="card card-alabaster">
          <div class="card-title">Day Summary</div>
          <p style="margin:0; font-size:10pt; color:#334155;">${escapeHtml(day.summary)}</p>
          ${
            day.id !== 'dec11'
              ? `<div class="link-row">
                  <a class="link-pill link-pill-primary" href="${gmapsCoordsUrl(day.coords[0], day.coords[1])}">
                    📍 Open Civitavecchia Cruise Terminal on Google Maps ↗
                  </a>
                </div>`
              : ''
          }
        </div>

        <h3 class="section-heading">Cruise Logistics &amp; Offline Checklist</h3>
        <div class="card">
          ${day.notes
            .map(
              (n) => `
            <div class="tip-item">
              <div class="tip-text">• &nbsp;${escapeHtml(n)}</div>
            </div>
          `
            )
            .join('')}
        </div>
      </section>
    `;
  }

  const guide = PORT_TRANSIT_GUIDES[day.id];
  const { blocks, stops } = buildCalendarSchedule(day, DEFAULT_SELECTIONS, true);
  const selectedIds = new Set(DEFAULT_SELECTIONS[day.id] || []);
  const orderMap = new Map(stops.map((s, i) => [s.id, i + 1]));
  const dayBudget = stops.reduce((sum, s) => sum + s.priceEur, 0);

  const stopCardsHtml = (
    await Promise.all(
      day.stops.map(async (stop) => {
        const isRec = selectedIds.has(stop.id);
        const orderNum = orderMap.get(stop.id);
        const rating = STOP_RATINGS[stop.id] || { stars: '4.7', count: '1.2k' };
        const photoPath = path.join(STOPS_DIR, `${stop.id}.jpg`);
        const photoUri = (await fileToDataUri(photoPath, 'image/jpeg')) || makeStopSvgDataUri(stop.name, stop.category);

        const gmapsPin = gmapsSearchUrl(`${stop.name}, ${stop.address}`);
        const gmapsFromPort = gmapsDirUrl(day.coords, [stop.lat, stop.lng], stop.transitMode);

        return `
          <div class="stop-card ${isRec ? 'recommended' : ''}">
            <img class="stop-photo" src="${photoUri}" alt="${escapeHtml(stop.name)}" />
            <div>
              <div>
                <span class="badge ${isRec ? 'badge-rec' : 'badge-opt'}">
                  ${isRec ? `Recommended Stop #${orderNum}` : 'Optional Alternative'}
                </span>
                <span class="small-meta" style="margin-left:8px;">
                  <strong>${escapeHtml(stop.category)}</strong> · ${formatTransitDuration(stop.durationMin)} ·
                  <strong>${stop.priceEur === 0 ? 'Free' : '€' + stop.priceEur}</strong> · ★ ${rating.stars} (${rating.count})
                </span>
              </div>
              <div class="stop-name">${escapeHtml(stop.name)}</div>
              <div class="small-meta" style="color:#0f2a44; font-weight:600;">
                🕒 ${escapeHtml(stop.bestTimeLabel)} · ${escapeHtml(stop.dayOfWeekNote)}
              </div>
              <div class="stop-addr">
                <strong>📍 Address:</strong> ${escapeHtml(stop.address)}
                <span style="color:#64748b; margin-left:6px;">(GPS: ${stop.lat.toFixed(4)}, ${stop.lng.toFixed(4)})</span>
              </div>
              <div style="font-size:9.3pt; color:#334155;">${escapeHtml(stop.summary)}</div>
              <div class="stop-notes">
                <div><strong>Solo Female Safety (${stop.soloRating}/5):</strong> ${escapeHtml(stop.soloTip)}</div>
                <div><strong>English Ease (${stop.englishRating}/5):</strong> ${stop.overlapType === 'fixed' ? 'Fixed timed entry / tour' : 'Flexible timing'}</div>
              </div>
              <div class="link-row">
                <a class="link-pill" href="${gmapsPin}">📍 Open in Google Maps ↗</a>
                <a class="link-pill" href="${gmapsFromPort}">🧭 Directions from Port ↗</a>
                ${(stop.links || [])
                  .slice(0, 2)
                  .map(
                    (l) => `<a class="link-pill link-pill-terra" href="${escapeHtml(l.url)}">${escapeHtml(l.label)} ↗</a>`
                  )
                  .join('')}
              </div>
            </div>
          </div>
        `;
      })
    )
  ).join('');

  return `
    <section class="day-section">
      <div class="hero-banner">
        <div>
          <div class="hero-kicker">MSC Sinfonia Offline Port Guide · ${escapeHtml(day.dateLabel)}</div>
          <div class="hero-title">${escapeHtml(day.title)}</div>
          <div class="hero-sub">Port Hours: ${escapeHtml(day.portHours)} · Est. Recommended Budget: €${dayBudget}</div>
        </div>
        <div class="all-aboard-pill">
          <div class="lbl">All Aboard</div>
          <div class="time">${escapeHtml(day.allAboard)}</div>
          <div class="dep">Ship sails ${escapeHtml(day.departTime)}</div>
        </div>
      </div>

      <div class="card card-taxi">
        <div class="card-title">🚕 Show Taxi Driver Card (Return to Ship)</div>
        <div class="taxi-phrase">“${escapeHtml(guide?.taxiPhrase || day.terminalAddress)}”</div>
        <div class="small-meta"><strong>Terminal:</strong> ${escapeHtml(day.terminalName)} &nbsp;|&nbsp; <strong>Address:</strong> ${escapeHtml(day.terminalAddress)}</div>
        <div class="small-meta"><strong>GPS:</strong> ${day.coords[0].toFixed(4)}, ${day.coords[1].toFixed(4)} &nbsp;|&nbsp; ${escapeHtml(day.portTransitNote)}</div>
        <div class="link-row">
          <a class="link-pill link-pill-primary" href="${gmapsSearchUrl(`${day.terminalName}, ${day.terminalAddress}`)}">
            ⚓ Open Cruise Terminal in Google Maps ↗
          </a>
          <a class="link-pill" href="${gmapsFullDayRouteUrl(day, stops)}">
            🗺️ Open Full Day Multi-Stop Route in Google Maps ↗
          </a>
        </div>
      </div>

      <div class="score-strip">
        <div class="score-item">
          <div>Solo Safety: <strong>${day.scorecard.safety}/5</strong></div>
          <div class="score-bar-bg"><div class="score-bar-fill" style="width:${(day.scorecard.safety / 5) * 100}%; background:#0f2a44;"></div></div>
        </div>
        <div class="score-item">
          <div>English Ease: <strong>${day.scorecard.english}/5</strong></div>
          <div class="score-bar-bg"><div class="score-bar-fill" style="width:${(day.scorecard.english / 5) * 100}%; background:#d95d39;"></div></div>
        </div>
        <div class="score-item">
          <div>Transit Ease: <strong>${day.scorecard.transit}/5</strong></div>
          <div class="score-bar-bg"><div class="score-bar-fill" style="width:${(day.scorecard.transit / 5) * 100}%; background:#059669;"></div></div>
        </div>
        <div class="score-item">
          <div>Price: <strong>${escapeHtml(day.scorecard.price)}</strong> · Est. <strong>€${dayBudget}</strong></div>
          <div class="small-meta">${stops.length} recommended stops</div>
        </div>
      </div>

      <h3 class="section-heading">Recommended Day Schedule</h3>
      <div class="sched-list">
        ${blocks
          .map((b) => {
            const tStr = `${formatMinToTime(b.start)}–${formatMinToTime(b.end)}`;
            if (b.type === 'stop') {
              const url = gmapsSearchUrl(`${b.stop.name}, ${b.stop.address}`);
              return `
                <div class="sched-stop">
                  <div style="display:flex; align-items:baseline; gap:12px;">
                    <span class="sched-time">${tStr}</span>
                    <div>
                      <div style="font-weight:700; font-size:10pt;">
                        <a href="${url}">${b.index + 1}. ${escapeHtml(b.title)} ↗</a>
                      </div>
                      <div class="small-meta">${escapeHtml(b.stop.address)}</div>
                    </div>
                  </div>
                  <div style="font-weight:700; color:#0f2a44; white-space:nowrap;">${b.stop.priceEur === 0 ? 'Free' : '€' + b.stop.priceEur}</div>
                </div>
              `;
            }
            if (b.type === 'transit') {
              const dirUrl = gmapsDirUrl(b.fromCoords, b.toCoords, b.transit?.mode);
              return `
                <div class="sched-transit">
                  <div style="display:flex; align-items:center; gap:12px;">
                    <span class="sched-time" style="color:#64748b;">${tStr}</span>
                    <span>${escapeHtml(b.title)} · ${escapeHtml(b.sub)}</span>
                  </div>
                  <a href="${dirUrl}" style="font-weight:700; white-space:nowrap;">Directions ↗</a>
                </div>
              `;
            }
            return `
              <div class="sched-transit" style="background:#f1f5f9; border-style:solid;">
                <div style="display:flex; align-items:center; gap:12px;">
                  <span class="sched-time">${tStr}</span>
                  <strong style="color:#0f2a44;">${escapeHtml(b.title)} · ${escapeHtml(b.sub)}</strong>
                </div>
              </div>
            `;
          })
          .join('')}
      </div>

      <h3 class="section-heading">All Stops &amp; Excursions (${day.stops.length} Options)</h3>
      ${stopCardsHtml}

      ${
        guide
          ? `
        <h3 class="section-heading">Port Transit &amp; Solo Female Safety Guide</h3>
        <div class="two-col">
          <div class="card card-alabaster">
            <div class="card-title">How to Book Taxis &amp; Local Transit (2026)</div>
            <div class="tip-text">${escapeHtml(guide.howToBook)}</div>
          </div>
          <div class="card" style="background:#fffbeb; border-color:#fde68a;">
            <div class="card-title" style="color:#92400e;">Practical &amp; Solo Safety Advice</div>
            <div class="tip-text" style="color:#78350f;">${escapeHtml(guide.safety)}</div>
          </div>
        </div>
      `
          : ''
      }

      <h3 class="section-heading">First-Timer Tips &amp; Tricks for ${escapeHtml(day.shortName)}</h3>
      <div class="card">
        ${day.tips
          .map(
            (tip) => `
          <div class="tip-item">
            <div class="tip-title">${escapeHtml(tip.title)}</div>
            <div class="tip-text">${formatTipLinksHtml(tip.text)}</div>
          </div>
        `
          )
          .join('')}
      </div>
    </section>
  `;
}

async function generatePdfFromHtml(browser, htmlContent, outPath, docTitle) {
  const page = await browser.newPage();
  await page.setContent(htmlContent, { waitUntil: 'load' });
  await page.pdf({
    path: outPath,
    format: 'A4',
    printBackground: true,
    displayHeaderFooter: true,
    headerTemplate: `<div style="font-size:7.5pt;color:#64748b;width:100%;padding:0 15mm;display:flex;justify-content:space-between;">
      <span>MSC Sinfonia · Western Mediterranean Offline Guide</span>
      <span>${escapeHtml(docTitle)}</span>
    </div>`,
    footerTemplate: `<div style="font-size:7.5pt;color:#64748b;width:100%;padding:0 15mm;display:flex;justify-content:space-between;">
      <span>Dec 10–17, 2026 · Clickable Google Maps &amp; Offline Reference</span>
      <span>Page <span class="pageNumber"></span> of <span class="totalPages"></span></span>
    </div>`,
    margin: { top: '16mm', right: '15mm', bottom: '18mm', left: '15mm' }
  });
  await page.close();
}

let browser = null;
try {
  browser = await chromium.launch({ headless: true });
} catch (err) {
  console.warn(`Playwright Chromium unavailable in this environment (${err.message.split('\n')[0]}).`);
  await generateAllPdfsWithPdfKit(PDFS_DIR);
  process.exit(0);
}

try {
  console.log('1. Generating individual day PDFs with clickable Google Maps links...');
  const allFragments = [];
  for (const day of CRUISE_DAYS) {
    const fragment = await buildDayHtmlFragment(day);
    allFragments.push(fragment);

    const fullHtml = `<!DOCTYPE html><html><head><meta charset="UTF-8" /><style>${pdfStyles()}</style></head><body>${fragment}</body></html>`;
    const outPath = path.join(PDFS_DIR, day.pdfFile);
    await generatePdfFromHtml(browser, fullHtml, outPath, `${day.dateLabel} · ${day.shortName}`);
    const stat = await fs.stat(outPath);
    console.log(`   ✓ ${day.pdfFile} (${Math.round(stat.size / 1024)} KB)`);
  }

  console.log('\n2. Generating Complete 8-Day Full Trip PDF...');
  let totalEst = 0;
  const rowsHtml = CRUISE_DAYS.map((day) => {
    if (!day.isPort) {
      return `<tr><td><strong>${escapeHtml(day.dateLabel)}</strong></td><td>${escapeHtml(day.title)}</td><td>${escapeHtml(day.portHours)}</td><td>—</td><td>—</td></tr>`;
    }
    const stops = getOrderedStopsForDay(day, DEFAULT_SELECTIONS, true);
    const cost = stops.reduce((s, x) => s + x.priceEur, 0);
    totalEst += cost;
    return `<tr>
      <td><strong>${escapeHtml(day.dateLabel)}</strong></td>
      <td>${escapeHtml(day.title)}</td>
      <td>${escapeHtml(day.portHours)}<br/><span style="color:#b84828;font-weight:700;">All Aboard ${escapeHtml(day.allAboard)}</span></td>
      <td>${stops.length} stops · €${cost}</td>
      <td><a href="${gmapsFullDayRouteUrl(day, stops)}" style="font-weight:700;">Open Route ↗</a></td>
    </tr>`;
  }).join('');

  const coverHtml = `
    <section class="day-section">
      <div class="cover-box">
        <div class="hero-kicker">Complete Offline Travel Pack · Dec 10–17, 2026</div>
        <h1>MSC Sinfonia · Western Mediterranean</h1>
        <p style="margin:8px 0 0; color:#cbd5e1; font-size:11pt;">
          Civitavecchia (Rome) Roundtrip · Valencia · Barcelona · Marseille · Genoa · Livorno (Florence &amp; Pisa)
        </p>
      </div>
      <h3 class="section-heading">8-Day At-a-Glance Itinerary (Est. Total: €${totalEst})</h3>
      <table class="summary-table">
        <thead>
          <tr><th>Date</th><th>Port / Activity</th><th>Hours &amp; All Aboard</th><th>Recommended Plan</th><th>Google Maps</th></tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
    </section>
  `;

  const fullTripHtml = `<!DOCTYPE html><html><head><meta charset="UTF-8" /><style>${pdfStyles()}</style></head><body>${coverHtml}${allFragments.join('')}</body></html>`;
  const fullTripPath = path.join(PDFS_DIR, FULL_TRIP_PDF.filename);
  await generatePdfFromHtml(browser, fullTripHtml, fullTripPath, 'Complete 8-Day Cruise Guide');
  const fullStat = await fs.stat(fullTripPath);
  console.log(`   ✓ ${FULL_TRIP_PDF.filename} (${Math.round(fullStat.size / 1024)} KB)`);
} finally {
  await browser.close();
}

console.log('\nAll offline PDFs generated successfully!');
