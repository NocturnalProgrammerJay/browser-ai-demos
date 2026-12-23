// Finding dog parks and vets: the search words, the map data and the distances. No page code here, so it can be tested.
export const RADIUS = 16000; // about 10 miles, in meters
const RAD = Math.PI / 180;

export function miles(a, b) {
  const h = Math.sin((b.lat - a.lat) * RAD / 2) ** 2 + Math.cos(a.lat * RAD) * Math.cos(b.lat * RAD) * Math.sin((b.lon - a.lon) * RAD / 2) ** 2;
  return 3958.8 * 2 * Math.asin(Math.sqrt(h));
}

/** "Find a vet near Austin." becomes { kind: 'vet', place: 'Austin' } */
export function readSearch(text) {
  const kind = /\b(vets?|veterinar\w*|clinics?|animal hospitals?|pet hospitals?|doctors?)\b/i.test(text) ? 'vet' : /\b(dog|bark|off.leash)?\s?(parks?|beach(es)?)\b/i.test(text) && /\b(dogs?|find|near|show|parks? (in|by|around|close))\b/i.test(text) ? 'park' : 'all';
  let place = text.trim().replace(/[.!?]+$/, '');
  const after = place.match(/\b(?:near|in|around|close to|by|at)\s+(?!me\b|here\b)(.+)$/i);
  if (after && (kind !== 'all' || /^\s*(find|show|search|look|where|what|i'?m|places?)\b/i.test(place))) place = after[1];
  const here = /\b(near|around|close to|by) (me|here)\b/i.test(place) || /^(my location|here)$/i.test(place);
  return { kind, place: here ? '' : place.trim(), here };
}

export const query = ({ lat, lon }) => `[out:json][timeout:20];(nwr[leisure=dog_park](around:${RADIUS},${lat},${lon});nwr[amenity=veterinary](around:${RADIUS},${lat},${lon}););out center tags 300;`;

const link = (url) => { try { const u = new URL(/^https?:/i.test(url) ? url : `https://${url}`); return /^https?:$/.test(u.protocol) && u.hostname.includes('.') ? u.href : null; } catch { return null; } };
const DAYS = { Mo: 'Mon', Tu: 'Tue', We: 'Wed', Th: 'Thu', Fr: 'Fri', Sa: 'Sat', Su: 'Sun' };
const clock = (h, m) => { const n = Number(h) % 24; return `${n % 12 || 12}${m === '00' ? '' : `:${m}`} ${n < 12 ? 'AM' : 'PM'}`; };
/** "Mo-Fr 08:00-18:00; Su off" becomes ["Mon to Fri, 8 AM to 6 PM", "Sun, closed"]. Anything unusual gives an empty list. */
export function hours(text = '') {
  if (text.trim() === '24/7') return ['Open 24 hours'];
  const lines = [];
  for (const part of text.split(/;\s*/).filter(Boolean)) {
    const m = part.match(/^((?:Mo|Tu|We|Th|Fr|Sa|Su)(?:[-,](?:Mo|Tu|We|Th|Fr|Sa|Su))*) (off|closed|(\d\d):(\d\d)-(\d\d):(\d\d))$/);
    if (!m) { if (/^PH/.test(part)) continue; return []; }
    const days = m[1].replace(/Mo|Tu|We|Th|Fr|Sa|Su/g, (d) => DAYS[d]).replace(/-/g, ' to ').replace(/,/g, ', ');
    lines.push(`${days}, ${m[3] ? /^00:00-(23:59|24:00)$/.test(m[2]) ? 'open all day' : `${clock(m[3], m[4])} to ${clock(m[5], m[6])}` : 'closed'}`);
  }
  return lines;
}

/** Turns raw map data into a list, nearest first. Leaves out parks only residents or members can use. */
export function readPlaces(elements, from) {
  const seen = [];
  return elements.map((e) => {
    const t = e.tags ?? {}, lat = e.lat ?? e.center?.lat, lon = e.lon ?? e.center?.lon;
    if (lat == null || lon == null) return null;
    const kind = t.leisure === 'dog_park' ? 'park' : 'vet';
    if (kind === 'park' && (/^(private|no|residents|members|permit)$/.test(t.access ?? '') || /\bresidents?\b/i.test(t.name ?? ''))) return null;
    if (kind === 'vet' && !t.name) return null;
    const street = [t['addr:housenumber'], t['addr:street']].filter(Boolean).join(' ');
    return {
      id: `${e.type ?? 'n'}${e.id}`, kind, lat, lon, name: t.name ?? 'Dog park', away: miles(from, { lat, lon }),
      address: t['addr:street'] ? [street, t['addr:city']].filter(Boolean).join(', ') : '',
      phone: (t.phone ?? t['contact:phone'] ?? '').split(';')[0].trim(), site: link(t.website ?? t['contact:website'] ?? ''),
      hours: hours(t.opening_hours), emergency: kind === 'vet' && (t.emergency === 'yes' || /emergency|24.?h/i.test(t.name)),
    };
  }).filter(Boolean).sort((a, b) => a.away - b.away)
    .filter((p) => { const copy = seen.some((o) => o.name === p.name && o.kind === p.kind && miles(o, p) < .12); seen.push(p); return !copy; });
}

/** A picture from above, from the U.S. Geological Survey. It only covers the United States. */
export function photo({ lat, lon }, width = 480, height = 320) {
  const x = lon * 20037508.34 / 180, y = Math.log(Math.tan((90 + lat) * RAD / 2)) / RAD * 20037508.34 / 180, h = 95 / Math.cos(lat * RAD), w = h * width / height;
  return `https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/export?bbox=${[x - w, y - h, x + w, y + h].map(Math.round)}&bboxSR=3857&imageSR=3857&size=${width},${height}&format=jpg&f=image`;
}
export const directions = ({ lat, lon }) => `https://www.google.com/maps/dir/?api=1&destination=${lat},${lon}`;
