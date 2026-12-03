import { TRANSIT_ICONS } from '../data/stopRatings.js';

export function formatTransitDuration(minutes) {
  const total = Math.max(1, Math.round(Number(minutes) || 0));
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (h > 0 && m > 0) return `${h}h ${m}m`;
  if (h > 0) return `${h}h`;
  return `${m}m`;
}

export function haversineKm(c1, c2) {
  const toRad = (d) => (d * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(c2[0] - c1[0]);
  const dLng = toRad(c2[1] - c1[1]);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(c1[0])) * Math.cos(toRad(c2[0])) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function calcBearing(from, to) {
  const toRad = (d) => (d * Math.PI) / 180;
  const toDeg = (r) => (r * 180) / Math.PI;
  const lat1 = toRad(from[0]);
  const lat2 = toRad(to[0]);
  const dLng = toRad(to[1] - from[1]);
  const y = Math.sin(dLng) * Math.cos(lat2);
  const x =
    Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);
  return (toDeg(Math.atan2(y, x)) + 360) % 360;
}

export function estimateTransit(fromCoords, toCoords, preferredMode, dayId = '', isPortLeg = false) {
  const km = haversineKm(fromCoords, toCoords);
  if (km < 0.25) {
    const mins = 4;
    const short = formatTransitDuration(mins);
    return {
      mins,
      mode: 'walk',
      modeName: 'Walk',
      icon: '🚶',
      short,
      costLabel: 'Free',
      label: `${short} walk`,
      calendarLine: `🚶 Walk · ${short} · Free`
    };
  }
  if (km < 1.6 && preferredMode !== 'train' && preferredMode !== 'bus') {
    const mins = Math.max(6, Math.round(km * 13));
    const short = formatTransitDuration(mins);
    return {
      mins,
      mode: 'walk',
      modeName: 'Walk',
      icon: '🚶',
      short,
      costLabel: 'Free',
      label: `${short} walk`,
      calendarLine: `🚶 Walk · ${short} · Free`
    };
  }
  if (km > 35) {
    const mins = Math.round(km * 1.15);
    const mode = preferredMode === 'bus' ? 'bus' : 'train';
    const icon = TRANSIT_ICONS[mode] || '🚆';
    const short = formatTransitDuration(mins);
    const modeName = mode === 'bus' ? 'Coach Bus' : 'Train';
    const costLabel = mode === 'bus' ? 'Included' : '~€10';
    return {
      mins,
      mode,
      modeName,
      icon,
      short,
      costLabel,
      label: `~${short} ${mode}`,
      calendarLine: `${icon} ${modeName} · ${short} · ${costLabel}`
    };
  }

  const mode = preferredMode && preferredMode !== 'walk' ? preferredMode : km > 5 ? 'taxi' : 'metro';
  const icon = TRANSIT_ICONS[mode] || '🚕';
  const mins = Math.max(10, Math.min(40, Math.round(km * 2.4 + 7)));
  const short = formatTransitDuration(mins);

  let modeName = mode.charAt(0).toUpperCase() + mode.slice(1);
  let costLabel = '~€15';
  if (mode === 'taxi') {
    if (dayId === 'dec13' && isPortLeg) costLabel = '~€18';
    else if (dayId === 'dec14' && isPortLeg) costLabel = '~€25';
    else if (dayId === 'dec12' && isPortLeg) costLabel = '~€15';
    else costLabel = km > 4 ? '~€14' : '~€10';
  } else if (mode === 'metro') {
    costLabel = '€2.55';
  } else if (mode === 'bus') {
    if (dayId === 'dec13' && isPortLeg) {
      modeName = 'Portbus';
      costLabel = '€5 RT';
    } else if (dayId === 'dec16' && isPortLeg) {
      modeName = 'Shuttle + Bus';
      costLabel = '~€7';
    } else {
      costLabel = '~€2';
    }
  } else if (mode === 'shuttle') {
    modeName = 'Shuttle';
    costLabel = isPortLeg ? 'Included' : '~€6';
  } else if (mode === 'train') {
    costLabel = '~€6';
  }

  return {
    mins,
    mode,
    modeName,
    icon,
    short,
    costLabel,
    label: `~${short} ${mode}`,
    calendarLine: `${icon} ${modeName} · ${short} · ${costLabel}`
  };
}

export function parseTimeToMin(str) {
  const [h, m] = str.split(':').map(Number);
  return h * 60 + m;
}

export function formatMinToTime(mins) {
  const h = Math.floor(mins / 60) % 24;
  const m = Math.round(mins % 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function getOrderedStopsForDay(day, selections, recommendedOrder = true) {
  const ids = selections[day.id] || [];
  let stops = ids.map((id) => day.stops.find((s) => s.id === id)).filter(Boolean);
  if (recommendedOrder && stops.length > 1) {
    stops = [...stops].sort((a, b) => a.preferredStartMin - b.preferredStartMin);
  }
  return stops;
}

export function buildCalendarSchedule(day, selections, recommendedOrder = true) {
  const stops = getOrderedStopsForDay(day, selections, recommendedOrder);
  const dockMin = parseTimeToMin(day.dockTime);
  const allAboardMin = parseTimeToMin(day.allAboard);
  const departMin = parseTimeToMin(day.departTime);

  const blocks = [];
  const overlaps = [];
  const warnings = [];

  // 1. Disembarkation block (30 min)
  let cursor = dockMin + 30;
  blocks.push({
    type: 'ship',
    start: dockMin,
    end: cursor,
    title: 'Ship Docks & Disembarkation',
    sub: day.terminalName
  });

  // 2. Place each stop & transit leg
  let prevCoords = day.coords;
  let prevName = day.terminalName;
  const placedStops = [];

  stops.forEach((stop, idx) => {
    const transit = estimateTransit(prevCoords, [stop.lat, stop.lng], stop.transitMode, day.id, idx === 0);
    const tStart = cursor;
    const tEnd = tStart + transit.mins;

    blocks.push({
      type: 'transit',
      start: tStart,
      end: tEnd,
      title: transit.calendarLine,
      sub: idx === 0 ? 'From cruise port' : 'Between stops',
      dayId: day.id,
      fromName: prevName,
      toName: stop.name,
      fromCoords: prevCoords,
      toCoords: [stop.lat, stop.lng],
      transit
    });

    let sStart;
    if (stop.overlapType === 'fixed') {
      sStart = stop.preferredStartMin;
    } else {
      sStart = Math.max(tEnd, recommendedOrder ? stop.preferredStartMin : tEnd);
    }
    const sEnd = sStart + stop.durationMin;

    const stopBlock = {
      type: 'stop',
      stop,
      index: idx,
      totalStops: stops.length,
      start: sStart,
      end: sEnd,
      title: stop.name,
      sub: `${stop.durationMin}m · ${stop.priceEur === 0 ? 'Free' : '€' + stop.priceEur}`
    };
    blocks.push(stopBlock);
    placedStops.push(stopBlock);

    cursor = Math.max(cursor, sEnd);
    prevCoords = [stop.lat, stop.lng];
    prevName = stop.name;
  });

  // 3. Return transit to port
  if (stops.length > 0) {
    const retTransit = estimateTransit(prevCoords, day.coords, stops[stops.length - 1].transitMode, day.id, true);
    blocks.push({
      type: 'transit',
      start: cursor,
      end: cursor + retTransit.mins,
      title: `${retTransit.icon} Return (${retTransit.modeName}) · ${retTransit.short} · ${retTransit.costLabel}`,
      sub: 'Back to MSC Sinfonia',
      dayId: day.id,
      fromName: prevName,
      toName: day.terminalName,
      fromCoords: prevCoords,
      toCoords: day.coords,
      transit: retTransit
    });
    cursor += retTransit.mins;
  }

  // 4. All-Aboard 60-min safety buffer
  blocks.push({
    type: 'buffer',
    start: allAboardMin,
    end: departMin,
    title: 'All-Aboard Safety Buffer',
    sub: `Onboard by ${day.allAboard} · Sails ${day.departTime}`
  });

  // 5. Smart Overlap Detection
  for (let i = 0; i < placedStops.length; i++) {
    for (let j = i + 1; j < placedStops.length; j++) {
      const a = placedStops[i];
      const b = placedStops[j];
      const ovStart = Math.max(a.start, b.start);
      const ovEnd = Math.min(a.end, b.end);
      if (ovStart < ovEnd) {
        const isHard = a.stop.overlapType === 'fixed' && b.stop.overlapType === 'fixed';
        overlaps.push({
          start: ovStart,
          end: ovEnd,
          severity: isHard ? 'hard' : 'soft',
          label: isHard
            ? `Hard Conflict (${formatMinToTime(ovStart)}–${formatMinToTime(ovEnd)})`
            : `Overlappable (${formatMinToTime(ovStart)}–${formatMinToTime(ovEnd)})`
        });
        warnings.push({
          severity: isHard ? 'hard' : 'soft',
          text: isHard
            ? `Hard Conflict: "${a.stop.name}" & "${b.stop.name}" are both fixed non-overlappable events (${formatMinToTime(ovStart)}–${formatMinToTime(ovEnd)}).`
            : `Soft/Overlappable Conflict: "${a.stop.name}" & "${b.stop.name}" overlap (${formatMinToTime(ovStart)}–${formatMinToTime(ovEnd)}), but dining/self-guided stops can be shifted or combined.`
        });
      }
    }
  }

  if (cursor > allAboardMin) {
    overlaps.push({
      start: allAboardMin,
      end: Math.min(departMin, cursor),
      severity: 'hard',
      label: `Past All-Aboard (${formatMinToTime(allAboardMin)})`
    });
    warnings.push({
      severity: 'hard',
      text: `Hard Conflict: Your day runs until ${formatMinToTime(cursor)}, cutting into the ${day.allAboard} All-Aboard safety buffer!`
    });
  }

  return { blocks, stops, overlaps, warnings, dockMin, departMin };
}
