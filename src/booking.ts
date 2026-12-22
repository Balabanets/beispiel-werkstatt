import { work } from './firm.ts';

export type Service = { id: number; name: string; duration: number; price: number | null };
export type Firm = { name: string; address: string; phone: string; timezone: string; hours: string[]; services: Service[]; closed: { start_at: number; end_at: number; reason: string }[] };
export type Slot = { start: number; date: string; time: string };

const api = (process.env.BOOKING_API || process.env.BOOKING_URL || 'http://localhost:3040').replace(/\/+$/, '');
/** Adresse, unter der Besucher das Buchungssystem öffnen; BOOKING_API ist der kürzere Weg innerhalb des Servers */
export const bookingUrl = (process.env.BOOKING_URL || api).replace(/\/+$/, '');

async function load(path: string) {
  const r = await fetch(api + path, { signal: AbortSignal.timeout(4000) });
  if (!r.ok) throw new Error(`${path}: ${r.status}`);
  return r.json();
}

/** Letzter bekannter Stand für den Fall, dass das Buchungssystem gerade nicht antwortet: die Website bleibt vollständig, nur die freien Zeiten fehlen */
let firm: Firm = {
  name: 'Werkstatt Kolbe & Tochter', address: 'Beispielweg 27, 12345 Musterstadt', phone: '01234 567 82', timezone: 'Europe/Berlin', closed: [],
  hours: ['07:30–12:00, 13:00–17:00', '07:30–12:00, 13:00–17:00', '07:30–12:00, 13:00–17:00', '07:30–12:00, 13:00–17:00', '07:30–17:00', '08:00–13:00', ''],
  services: [[1, 'Reifenwechsel, 4 Räder', 30, 3900], [2, 'Ölwechsel mit Filter', 45, 8900], [3, 'Bremsen prüfen', 30, 2500], [4, 'Inspektion', 120, 19900], [5, 'Fehlersuche', 60, 7500]]
    .map(([id, name, duration, price]) => ({ id, name, duration, price }) as Service),
};
let fresh = 0;
export async function getFirm(): Promise<Firm> {
  if (Date.now() - fresh > 60_000) {
    fresh = Date.now();
    try {
      const f = await load('/api/firm');
      firm = { ...f, services: f.services.filter((s: Service) => work[s.id]).map((s: { name: { de: string } }) => ({ ...s, name: s.name.de })) };
    } catch (e) {
      console.error('Buchungssystem:', e instanceof Error ? e.message : e);
    }
  }
  return firm;
}

const cache = new Map<number, { at: number; slots: Promise<Slot[]> }>();
/** Freie Zeiten, höchstens 20 Sekunden alt. Leere Liste heißt: gerade nicht abrufbar oder nichts frei. */
export function freeSlots(service: number): Promise<Slot[]> {
  const known = cache.get(service);
  if (known && Date.now() - known.at < 20_000) return known.slots;
  const slots = load(`/api/slots?service=${service}`)
    .then(({ days }: { days: { date: string; slots: [number, string][] }[] }) => days.flatMap((d) => d.slots.map(([start, time]) => ({ start, date: d.date, time }))))
    .catch((e) => {
      console.error('Freie Zeiten:', e instanceof Error ? e.message : e);
      return [];
    });
  cache.set(service, { at: Date.now(), slots });
  return slots;
}
/** Eine Auswahl, die weiterhilft: höchstens zwei Zeiten je Tag, vormittags und nachmittags */
export function pick(slots: Slot[], n: number): Slot[] {
  const out: Slot[] = [];
  for (const date of new Set(slots.map((s) => s.date))) {
    const day = slots.filter((s) => s.date === date);
    out.push(day[0], ...day.filter((s) => s.time >= '13:00' && s !== day[0]).slice(0, 1));
  }
  return out.slice(0, n);
}

export const slotLink = (service: number, slot?: Slot) => `${bookingUrl}/de?service=${service}${slot ? `&start=${slot.start}` : ''}`;
export const euro = (cents: number | null) => (cents === null ? 'nach Aufwand' : new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR', minimumFractionDigits: cents % 100 ? 2 : 0 }).format(cents / 100));
export const dayName = (date: string, o: Intl.DateTimeFormatOptions = { weekday: 'short', day: 'numeric', month: 'numeric' }) => new Intl.DateTimeFormat('de-DE', { ...o, timeZone: 'UTC' }).format(new Date(`${date}T00:00:00Z`));

/** „Heute bis 17:00 geöffnet“: rechnet in der Zeit der Werkstatt, Feiertage eingeschlossen */
export function openNow(f: Firm, now = Date.now()) {
  const local = new Date(now).toLocaleString('sv-SE', { timeZone: f.timezone });
  const time = local.slice(11, 16);
  const weekday = (new Date(`${local.slice(0, 10)}T00:00:00Z`).getUTCDay() + 6) % 7;
  const closed = f.closed.find((c) => c.start_at <= now && c.end_at > now);
  if (closed) return `Heute geschlossen${closed.reason ? ` (${closed.reason})` : ''}`;
  const spans = f.hours[weekday].split(', ').filter(Boolean).map((s) => s.split('–'));
  const current = spans.find(([a, b]) => time >= a && time < b);
  if (current) return `Jetzt geöffnet bis ${current[1]} Uhr`;
  const next = spans.find(([a]) => a > time);
  return next ? `Öffnet heute um ${next[0]} Uhr` : 'Gerade geschlossen';
}
