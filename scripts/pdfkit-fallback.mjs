import fs from 'node:fs';
import path from 'node:path';
import PDFDocument from 'pdfkit';
import { CRUISE_DAYS } from '../src/data/cruiseDays.js';
import { DEFAULT_SELECTIONS, FULL_TRIP_PDF, STOP_RATINGS } from '../src/data/stopRatings.js';
import { PORT_TRANSIT_GUIDES } from '../src/data/transitGuides.js';
import {
  buildCalendarSchedule,
  formatMinToTime,
  formatTransitDuration,
  getOrderedStopsForDay
} from '../src/modules/scheduler.js';

const NAVY = '#0f2a44';
const TERRACOTTA = '#d95d39';
const LINK_BLUE = '#1d4ed8';
const SLATE = '#475569';
const MUTED = '#64748b';
const BORDER = '#cbd5e1';
const ALABASTER = '#f8f7f4';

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

function stripNonAsciiForPdfKit(str = '') {
  return String(str)
    .replace(/[🚶🚇🚌🚆🚕🚐⚓📍🗺️🕒⭐★✓⚠⛔⛵📥📋]/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function ensureSpace(doc, needed = 90) {
  if (doc.y + needed > doc.page.height - doc.page.margins.bottom) {
    doc.addPage();
  }
}

function drawSectionHeading(doc, title) {
  ensureSpace(doc, 70);
  doc.moveDown(0.7);
  const left = doc.page.margins.left;
  const width = doc.page.width - doc.page.margins.left - doc.page.margins.right;
  doc.fillColor(NAVY).font('Helvetica-Bold').fontSize(13).text(title, left, doc.y, { width });
  const lineY = doc.y + 4;
  doc.moveTo(left, lineY).lineTo(left + width, lineY).lineWidth(1.4).strokeColor(NAVY).stroke();
  doc.y = lineY + 12;
}

function renderTipWithLinks(doc, tip, left, width) {
  // Parse {loc:lat,lng,Label} tokens so each location is a clickable Google Maps link
  const regex = /\{loc:([^,]+),([^,]+),([^}]+)\}/g;
  const parts = [];
  let lastIndex = 0;
  let match;
  while ((match = regex.exec(tip.text)) !== null) {
    if (match.index > lastIndex) {
      parts.push({ type: 'text', value: tip.text.slice(lastIndex, match.index) });
    }
    parts.push({
      type: 'link',
      label: match[3],
      url: gmapsCoordsUrl(match[1].trim(), match[2].trim())
    });
    lastIndex = regex.lastIndex;
  }
  if (lastIndex < tip.text.length) {
    parts.push({ type: 'text', value: tip.text.slice(lastIndex) });
  }

  ensureSpace(doc, 54);
  doc.fillColor(NAVY).font('Helvetica-Bold').fontSize(10).text(tip.title, left, doc.y, { width });
  doc.y += 3;

  doc.fontSize(9.2);
  parts.forEach((p, idx) => {
    const isLast = idx === parts.length - 1;
    if (p.type === 'link') {
      doc
        .fillColor(LINK_BLUE)
        .font('Helvetica-Bold')
        .text(p.label, {
          width,
          link: p.url,
          underline: true,
          continued: !isLast,
          lineGap: 3.5
        });
    } else {
      doc
        .fillColor('#334155')
        .font('Helvetica')
        .text(p.value, {
          width,
          continued: !isLast,
          lineGap: 3.5
        });
    }
  });
  doc.y += 12;
}

function renderDayToPdfDoc(doc, day) {
  const left = doc.page.margins.left;
  const width = doc.page.width - doc.page.margins.left - doc.page.margins.right;

  // Hero Header Banner
  const bannerY = doc.y;
  const bannerH = 74;
  doc.roundedRect(left, bannerY, width, bannerH, 10).fill(NAVY);
  doc
    .fillColor('#f8b4a0')
    .font('Helvetica-Bold')
    .fontSize(8.5)
    .text(`MSC SINFONIA OFFLINE GUIDE  ·  ${day.dateLabel.toUpperCase()}`, left + 16, bannerY + 12);
  doc
    .fillColor('#ffffff')
    .font('Helvetica-Bold')
    .fontSize(17)
    .text(day.title, left + 16, bannerY + 26, { width: width - 150 });
  doc
    .fillColor('#cbd5e1')
    .font('Helvetica')
    .fontSize(9.5)
    .text(`Port Hours: ${day.portHours}`, left + 16, bannerY + 51);

  if (day.isPort) {
    doc.roundedRect(left + width - 124, bannerY + 12, 110, 50, 7).fill(TERRACOTTA);
    doc
      .fillColor('#ffffff')
      .font('Helvetica-Bold')
      .fontSize(7.5)
      .text('ALL ABOARD', left + width - 124, bannerY + 17, { width: 110, align: 'center' });
    doc
      .fontSize(16)
      .text(day.allAboard, left + width - 124, bannerY + 28, { width: 110, align: 'center' });
    doc
      .font('Helvetica')
      .fontSize(8)
      .text(`Sails ${day.departTime}`, left + width - 124, bannerY + 47, { width: 110, align: 'center' });
  }

  doc.y = bannerY + bannerH + 18;

  if (!day.isPort) {
    // Non-port day (Embarkation / At Sea / Disembarkation)
    doc.fillColor(NAVY).font('Helvetica-Bold').fontSize(11).text('Day Summary', left, doc.y);
    doc.y += 6;
    doc.fillColor('#334155').font('Helvetica').fontSize(10).text(day.summary, left, doc.y, { width, lineGap: 4 });
    doc.y += 12;

    if (day.id !== 'dec11') {
      doc
        .fillColor(LINK_BLUE)
        .font('Helvetica-Bold')
        .fontSize(9.5)
        .text('Open Civitavecchia Cruise Terminal on Google Maps  >', left, doc.y, {
          link: gmapsCoordsUrl(day.coords[0], day.coords[1]),
          underline: true
        });
      doc.y += 14;
    }

    drawSectionHeading(doc, 'Cruise Logistics & Offline Checklist');
    day.notes.forEach((n) => {
      ensureSpace(doc, 42);
      doc
        .fillColor('#334155')
        .font('Helvetica')
        .fontSize(9.8)
        .text(`•   ${n}`, left + 6, doc.y, { width: width - 12, lineGap: 4 });
      doc.y += 10;
    });
    return;
  }

  const guide = PORT_TRANSIT_GUIDES[day.id];
  const { blocks, stops } = buildCalendarSchedule(day, DEFAULT_SELECTIONS, true);
  const selectedIds = new Set(DEFAULT_SELECTIONS[day.id] || []);
  const orderMap = new Map(stops.map((s, i) => [s.id, i + 1]));
  const dayBudget = stops.reduce((sum, s) => sum + s.priceEur, 0);

  // Taxi Driver Card + Clickable Google Maps Quick Links
  const taxiPhrase = `"${guide?.taxiPhrase || day.terminalAddress}"`;
  const termInfo = `Terminal: ${day.terminalName}\nAddress: ${day.terminalAddress}   |   GPS: ${day.coords[0].toFixed(4)}, ${day.coords[1].toFixed(4)}\nTransit: ${day.portTransitNote}`;

  doc.font('Helvetica-Bold').fontSize(11);
  const phraseH = doc.heightOfString(taxiPhrase, { width: width - 28, lineGap: 3 });
  doc.font('Helvetica').fontSize(9);
  const termH = doc.heightOfString(termInfo, { width: width - 28, lineGap: 3 });
  const taxiBoxH = 26 + phraseH + 10 + termH + 34;

  ensureSpace(doc, taxiBoxH + 16);
  const boxY = doc.y;
  doc.roundedRect(left, boxY, width, taxiBoxH, 8).fillAndStroke('#fffbeb', '#f59e0b');
  doc
    .fillColor('#92400e')
    .font('Helvetica-Bold')
    .fontSize(8.2)
    .text('SHOW TAXI DRIVER CARD (RETURN TO SHIP)', left + 14, boxY + 12);
  doc
    .fillColor(NAVY)
    .font('Helvetica-Bold')
    .fontSize(11)
    .text(taxiPhrase, left + 14, boxY + 26, { width: width - 28, lineGap: 3 });
  const termY = boxY + 26 + phraseH + 8;
  doc
    .fillColor(SLATE)
    .font('Helvetica')
    .fontSize(9)
    .text(termInfo, left + 14, termY, { width: width - 28, lineGap: 3 });

  const linkRowY = termY + termH + 10;
  doc
    .fillColor(LINK_BLUE)
    .font('Helvetica-Bold')
    .fontSize(9)
    .text('Open Cruise Terminal in Google Maps  >', left + 14, linkRowY, {
      link: gmapsSearchUrl(`${day.terminalName}, ${day.terminalAddress}`),
      underline: true,
      continued: true
    })
    .fillColor(SLATE)
    .font('Helvetica')
    .text('      |      ', { link: null, underline: false, continued: true })
    .fillColor(LINK_BLUE)
    .font('Helvetica-Bold')
    .text('Open Full Day Route in Google Maps  >', {
      link: gmapsFullDayRouteUrl(day, stops),
      underline: true
    });

  doc.y = boxY + taxiBoxH + 16;

  // Compact Scorecard Strip
  const scY = doc.y;
  doc.roundedRect(left, scY, width, 36, 7).fillAndStroke(ALABASTER, BORDER);
  doc
    .fillColor(NAVY)
    .font('Helvetica-Bold')
    .fontSize(9)
    .text(
      `Solo Safety: ${day.scorecard.safety}/5    ·    English Ease: ${day.scorecard.english}/5    ·    Transit Ease: ${day.scorecard.transit}/5    ·    Price: ${day.scorecard.price}    ·    Est. Day Total: €${dayBudget}`,
      left + 12,
      scY + 13,
      { width: width - 24, align: 'center' }
    );
  doc.y = scY + 46;

  // Recommended Day Schedule
  drawSectionHeading(doc, 'Recommended Day Schedule (Tap Any Stop or Leg for Google Maps)');

  blocks.forEach((b) => {
    const tStr = `${formatMinToTime(b.start)}–${formatMinToTime(b.end)}`;
    if (b.type === 'stop') {
      ensureSpace(doc, 52);
      const sy = doc.y;
      const stopH = 44;
      doc.roundedRect(left, sy, width, stopH, 6).fillAndStroke('#ffffff', BORDER);
      doc.rect(left, sy, 4, stopH).fill(TERRACOTTA);

      doc.fillColor(NAVY).font('Helvetica-Bold').fontSize(9).text(tStr, left + 12, sy + 9, { width: 76 });
      doc
        .fillColor(LINK_BLUE)
        .font('Helvetica-Bold')
        .fontSize(9.8)
        .text(`${b.index + 1}. ${b.title}`, left + 90, sy + 8, {
          width: width - 150,
          link: gmapsSearchUrl(`${b.stop.name}, ${b.stop.address}`),
          underline: true,
          lineBreak: false
        });
      doc
        .fillColor(MUTED)
        .font('Helvetica')
        .fontSize(8.2)
        .text(b.stop.address, left + 90, sy + 24, { width: width - 150, lineBreak: false });
      doc
        .fillColor(NAVY)
        .font('Helvetica-Bold')
        .fontSize(9.5)
        .text(b.stop.priceEur === 0 ? 'Free' : `€${b.stop.priceEur}`, left + width - 52, sy + 15, {
          width: 42,
          align: 'right'
        });

      doc.y = sy + stopH + 8;
    } else if (b.type === 'transit') {
      ensureSpace(doc, 28);
      const ty = doc.y;
      doc.roundedRect(left + 8, ty, width - 16, 24, 5).fillAndStroke('#f8fafc', '#e2e8f0');
      doc.fillColor(SLATE).font('Helvetica-Bold').fontSize(8.2).text(tStr, left + 16, ty + 7, { width: 70 });
      doc
        .fillColor(SLATE)
        .font('Helvetica')
        .fontSize(8.4)
        .text(`${stripNonAsciiForPdfKit(b.title)}  (${b.sub})`, left + 90, ty + 7, {
          width: width - 195,
          lineBreak: false
        });
      doc
        .fillColor(LINK_BLUE)
        .font('Helvetica-Bold')
        .fontSize(8.2)
        .text('Directions >', left + width - 92, ty + 7, {
          width: 74,
          align: 'right',
          link: gmapsDirUrl(b.fromCoords, b.toCoords, b.transit?.mode),
          underline: true
        });
      doc.y = ty + 30;
    } else {
      ensureSpace(doc, 28);
      const ty = doc.y;
      doc.roundedRect(left + 8, ty, width - 16, 24, 5).fillAndStroke('#f1f5f9', '#cbd5e1');
      doc.fillColor(NAVY).font('Helvetica-Bold').fontSize(8.2).text(tStr, left + 16, ty + 7, { width: 70 });
      doc
        .fillColor(NAVY)
        .font('Helvetica-Bold')
        .fontSize(8.4)
        .text(`${b.title}  ·  ${b.sub}`, left + 90, ty + 7, { width: width - 110, lineBreak: false });
      doc.y = ty + 30;
    }
  });

  // All Stops & Excursions (Dynamic height + generous spacing)
  drawSectionHeading(doc, `All Stops & Excursions (${day.stops.length} Options)`);

  day.stops.forEach((stop) => {
    const isRec = selectedIds.has(stop.id);
    const orderNum = orderMap.get(stop.id);
    const rating = STOP_RATINGS[stop.id] || { stars: '4.7', count: '1.2k' };
    const innerW = width - 28;

    const tagText = `${isRec ? `RECOMMENDED STOP #${orderNum}` : 'OPTIONAL ALTERNATIVE'}   ·   ${stop.category}   ·   ${formatTransitDuration(stop.durationMin)}   ·   ${stop.priceEur === 0 ? 'Free' : '€' + stop.priceEur}   ·   Rating ${rating.stars} (${rating.count})`;
    const addrText = `Address: ${stop.address}   (GPS: ${stop.lat.toFixed(4)}, ${stop.lng.toFixed(4)})`;
    const timingText = `Hours & Timing: ${stop.bestTimeLabel}   |   ${stop.dayOfWeekNote}`;
    const soloText = `Solo Female Safety (${stop.soloRating}/5): ${stop.soloTip}`;

    doc.font('Helvetica-Bold').fontSize(8);
    const hTag = doc.heightOfString(tagText, { width: innerW });
    doc.font('Helvetica-Bold').fontSize(11.5);
    const hName = doc.heightOfString(stop.name, { width: innerW });
    doc.font('Helvetica-Bold').fontSize(8.6);
    const hAddr = doc.heightOfString(addrText, { width: innerW, lineGap: 2.5 });
    doc.font('Helvetica').fontSize(8.6);
    const hTiming = doc.heightOfString(timingText, { width: innerW, lineGap: 2.5 });
    doc.font('Helvetica').fontSize(9.2);
    const hSum = doc.heightOfString(stop.summary, { width: innerW, lineGap: 3 });
    doc.font('Helvetica').fontSize(8.6);
    const hSolo = doc.heightOfString(soloText, { width: innerW, lineGap: 2.5 });

    const cardH = 14 + hTag + 5 + hName + 7 + hAddr + 6 + hTiming + 8 + hSum + 8 + hSolo + 26 + 12;
    ensureSpace(doc, cardH + 12);

    const sy = doc.y;
    doc.roundedRect(left, sy, width, cardH, 8).fillAndStroke(isRec ? '#ffffff' : ALABASTER, BORDER);
    if (isRec) doc.rect(left, sy, 4.5, cardH).fill(TERRACOTTA);

    let cy = sy + 14;
    doc
      .fillColor(isRec ? TERRACOTTA : SLATE)
      .font('Helvetica-Bold')
      .fontSize(8)
      .text(tagText, left + 14, cy, { width: innerW });
    cy += hTag + 5;

    doc
      .fillColor(NAVY)
      .font('Helvetica-Bold')
      .fontSize(11.5)
      .text(stop.name, left + 14, cy, { width: innerW });
    cy += hName + 7;

    doc
      .fillColor('#1e293b')
      .font('Helvetica-Bold')
      .fontSize(8.6)
      .text(addrText, left + 14, cy, { width: innerW, lineGap: 2.5 });
    cy += hAddr + 6;

    doc
      .fillColor(SLATE)
      .font('Helvetica')
      .fontSize(8.6)
      .text(timingText, left + 14, cy, { width: innerW, lineGap: 2.5 });
    cy += hTiming + 8;

    doc
      .fillColor('#334155')
      .font('Helvetica')
      .fontSize(9.2)
      .text(stop.summary, left + 14, cy, { width: innerW, lineGap: 3 });
    cy += hSum + 8;

    doc
      .fillColor(NAVY)
      .font('Helvetica')
      .fontSize(8.6)
      .text(soloText, left + 14, cy, { width: innerW, lineGap: 2.5 });
    cy += hSolo + 10;

    // Clickable links row: Google Maps + Directions from Port + First Official/Booking link
    const linkItems = [
      { label: 'Open in Google Maps >', url: gmapsSearchUrl(`${stop.name}, ${stop.address}`) },
      { label: 'Directions from Port >', url: gmapsDirUrl(day.coords, [stop.lat, stop.lng], stop.transitMode) }
    ];
    if (stop.links && stop.links.length > 0) {
      linkItems.push({ label: `${stop.links[0].label} >`, url: stop.links[0].url });
    }

    doc.fontSize(8.6);
    linkItems.forEach((item, idx) => {
      const isLast = idx === linkItems.length - 1;
      doc
        .fillColor(LINK_BLUE)
        .font('Helvetica-Bold')
        .text(item.label, idx === 0 ? left + 14 : undefined, idx === 0 ? cy : undefined, {
          link: item.url,
          underline: true,
          continued: !isLast
        });
      if (!isLast) {
        doc.fillColor(MUTED).font('Helvetica').text('     |     ', { link: null, underline: false, continued: true });
      }
    });

    doc.y = sy + cardH + 14;
  });

  // Port Transit & Safety Guide
  if (guide) {
    drawSectionHeading(doc, 'Port Transit & Solo Female Safety Guide');

    ensureSpace(doc, 70);
    doc.fillColor(NAVY).font('Helvetica-Bold').fontSize(9.8).text('How to Book Taxis & Local Transit (2026)', left, doc.y, { width });
    doc.y += 4;
    doc.fillColor('#334155').font('Helvetica').fontSize(9.2).text(guide.howToBook, left, doc.y, { width, lineGap: 3.5 });
    doc.y += 14;

    ensureSpace(doc, 70);
    doc.fillColor('#92400e').font('Helvetica-Bold').fontSize(9.8).text('Solo Female & Practical Safety Advice', left, doc.y, { width });
    doc.y += 4;
    doc.fillColor('#78350f').font('Helvetica').fontSize(9.2).text(guide.safety, left, doc.y, { width, lineGap: 3.5 });
    doc.y += 14;
  }

  // First-Timer Tips & Tricks (with clickable Google Maps location links!)
  drawSectionHeading(doc, `First-Timer Tips & Tricks for ${day.shortName} (Tap Locations for Google Maps)`);
  day.tips.forEach((tip) => {
    renderTipWithLinks(doc, tip, left, width);
  });
}

async function writePdfFile(outPath, buildFn) {
  await new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 46 });
    const stream = fs.createWriteStream(outPath);
    doc.pipe(stream);
    buildFn(doc);
    doc.end();
    stream.on('finish', resolve);
    stream.on('error', reject);
  });
}

export async function generateAllPdfsWithPdfKit(pdfsDir) {
  console.log('Generating airy, clickable-link offline PDFs via PDFKit...\n');

  for (const day of CRUISE_DAYS) {
    const outPath = path.join(pdfsDir, day.pdfFile);
    await writePdfFile(outPath, (doc) => {
      renderDayToPdfDoc(doc, day);
    });
    const stat = fs.statSync(outPath);
    console.log(`   ✓ ${day.pdfFile} (${Math.round(stat.size / 1024)} KB)`);
  }

  const fullPath = path.join(pdfsDir, FULL_TRIP_PDF.filename);
  await writePdfFile(fullPath, (doc) => {
    const left = doc.page.margins.left;
    const width = doc.page.width - doc.page.margins.left - doc.page.margins.right;

    // Cover page
    const coverY = doc.y;
    doc.roundedRect(left, coverY, width, 108, 12).fill(NAVY);
    doc
      .fillColor('#f8b4a0')
      .font('Helvetica-Bold')
      .fontSize(9)
      .text('COMPLETE OFFLINE TRAVEL PACK  ·  DEC 10–17, 2026', left + 20, coverY + 18);
    doc
      .fillColor('#ffffff')
      .font('Helvetica-Bold')
      .fontSize(22)
      .text('MSC Sinfonia · Western Mediterranean', left + 20, coverY + 36);
    doc
      .fillColor('#cbd5e1')
      .font('Helvetica')
      .fontSize(10.5)
      .text('Civitavecchia Roundtrip · Valencia · Barcelona · Marseille · Genoa · Livorno', left + 20, coverY + 72);

    doc.y = coverY + 128;

    drawSectionHeading(doc, '8-Day At-a-Glance Itinerary & Quick Google Maps Links');

    CRUISE_DAYS.forEach((d) => {
      ensureSpace(doc, 46);
      const stops = d.isPort ? getOrderedStopsForDay(d, DEFAULT_SELECTIONS, true) : [];
      const cost = stops.reduce((s, x) => s + x.priceEur, 0);
      const extra = d.isPort ? `Port ${d.portHours} · All Aboard ${d.allAboard} · ${stops.length} stops (€${cost})` : d.portHours;

      const ry = doc.y;
      doc.roundedRect(left, ry, width, 38, 6).fillAndStroke(d.isPort ? '#ffffff' : ALABASTER, BORDER);
      doc
        .fillColor(NAVY)
        .font('Helvetica-Bold')
        .fontSize(10)
        .text(`${d.dateLabel}  —  ${d.title}`, left + 12, ry + 7, { width: width - 130, lineBreak: false });
      doc
        .fillColor(SLATE)
        .font('Helvetica')
        .fontSize(8.5)
        .text(extra, left + 12, ry + 22, { width: width - 130, lineBreak: false });

      if (d.isPort) {
        doc
          .fillColor(LINK_BLUE)
          .font('Helvetica-Bold')
          .fontSize(8.5)
          .text('Open Route >', left + width - 108, ry + 14, {
            width: 96,
            align: 'right',
            link: gmapsFullDayRouteUrl(d, stops),
            underline: true
          });
      }
      doc.y = ry + 46;
    });

    CRUISE_DAYS.forEach((day) => {
      doc.addPage();
      renderDayToPdfDoc(doc, day);
    });
  });

  const fullStat = fs.statSync(fullPath);
  console.log(`   ✓ ${FULL_TRIP_PDF.filename} (${Math.round(fullStat.size / 1024)} KB)`);
}
