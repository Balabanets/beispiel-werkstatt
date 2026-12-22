import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import zlib from 'node:zlib';
import { freeSlots, getFirm } from './booking.ts';
import { answer, type Turn } from './chat.ts';
import { work } from './firm.ts';
import { home, order, plain } from './page.ts';

const root = path.join(import.meta.dirname, '..');
const booking = (process.env.BOOKING_URL || 'http://localhost:3040').replace(/\/+$/, '');
const HEADERS = {
  'content-security-policy': `default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; font-src 'self'; connect-src 'self'; form-action 'self' ${booking}; base-uri 'none'; frame-ancestors 'none'`,
  'x-content-type-options': 'nosniff', 'referrer-policy': 'strict-origin-when-cross-origin', 'permissions-policy': 'camera=(), microphone=(), geolocation=()',
};

/** Alle festen Dateien liegen beim Start im Speicher: nur was hier steht, kann abgerufen werden */
const files = new Map<string, { type: string; body: Buffer; gzip: Buffer | null; tag: string }>();
const add = (url: string, file: string, type: string) => {
  const body = fs.readFileSync(path.join(root, file));
  files.set(url, { type, body, gzip: type.includes('font') ? null : zlib.gzipSync(body), tag: `"${body.length}-${fs.statSync(path.join(root, file)).mtimeMs}"` });
};
add('/site.css', 'public/site.css', 'text/css; charset=utf-8');
add('/site.js', 'public/site.js', 'text/javascript; charset=utf-8');
add('/icon.svg', 'public/icon.svg', 'image/svg+xml');
for (const [name, file] of [['barlow-400', 'barlow/files/barlow-latin-400-normal'], ['barlow-600', 'barlow/files/barlow-latin-600-normal'], ['barlow-condensed-600', 'barlow-condensed/files/barlow-condensed-latin-600-normal']])
  add(`/fonts/${name}.woff2`, `node_modules/@fontsource/${file}.woff2`, 'font/woff2');

/** Begrenzt Fragen an den Assistenten: je Besucher und insgesamt am Tag, damit die Rechnung nicht davonläuft */
const seen = new Map<string, number[]>();
export function allowed(who: string, max: number, span: number, now = Date.now()) {
  const recent = (seen.get(who) ?? []).filter((t) => t > now - span);
  if (recent.length >= max) return false;
  seen.set(who, [...recent, now]);
  return true;
}
setInterval(() => { for (const [k, v] of seen) if (v.at(-1)! < Date.now() - 864e5) seen.delete(k); }, 36e5).unref();
const visitor = (req: http.IncomingMessage) => String(req.headers[process.env.CLIENT_IP_HEADER || 'x-forwarded-for'] ?? '').split(',').at(-1)!.trim() || req.socket.remoteAddress || '';

async function body(req: http.IncomingMessage) {
  let text = '';
  for await (const chunk of req.setEncoding('utf8')) if ((text += chunk).length > 20_000) throw new Error('zu groß');
  return JSON.parse(text);
}
export function turns(input: unknown): Turn[] | null {
  if (!Array.isArray(input)) return null;
  const list = input.slice(-8).filter((t) => t && (t.role === 'user' || t.role === 'assistant') && typeof t.content === 'string' && t.content.trim())
    .map((t) => ({ role: t.role, content: t.content.trim().slice(0, t.role === 'user' ? 500 : 900) }) as Turn);
  return list.at(-1)?.role === 'user' ? list : null;
}

const server = http.createServer(async (req, res) => {
  const send = (status: number, type: string, content: string | Buffer, extra: http.OutgoingHttpHeaders = {}) => {
    const zip = typeof content === 'string' && content.length > 1000 && /\bgzip\b/.test(String(req.headers['accept-encoding']));
    res.writeHead(status, { ...HEADERS, 'content-type': type, vary: 'accept-encoding', 'cache-control': 'no-cache', ...(zip ? { 'content-encoding': 'gzip' } : {}), ...extra });
    res.end(req.method === 'HEAD' ? undefined : zip ? zlib.gzipSync(content) : content);
  };
  const json = (status: number, data: unknown) => send(status, 'application/json; charset=utf-8', JSON.stringify(data), { 'cache-control': 'no-store' });
  const html = (status: number, page: string) => send(status, 'text/html; charset=utf-8', page);
  try {
    const url = new URL(req.url ?? '/', 'http://x');
    if (url.pathname === '/api/chat') {
      if (req.method !== 'POST') return json(405, {});
      if (!allowed(visitor(req), 20, 6e5) || !allowed('alle', Number(process.env.CHAT_PER_DAY) || 500, 864e5)) return json(429, {});
      const t = turns(await body(req).then((b) => b.messages, () => null));
      return t ? json(200, await answer(t, await getFirm())) : json(400, {});
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') return json(405, {});
    const file = files.get(url.pathname);
    if (file) {
      if (req.headers['if-none-match'] === file.tag) return void res.writeHead(304, { etag: file.tag }).end();
      const zip = file.gzip && /\bgzip\b/.test(String(req.headers['accept-encoding']));
      return send(200, file.type, zip ? file.gzip! : file.body, { etag: file.tag, 'cache-control': file.gzip ? 'no-cache' : 'public, max-age=31536000, immutable', ...(zip ? { 'content-encoding': 'gzip' } : {}) });
    }
    if (url.pathname === '/api/health') return json(200, { ok: true });
    const f = await getFirm();
    const wanted = Number(url.searchParams.get('leistung'));
    const id = f.services.some((s) => s.id === wanted) ? wanted : (f.services.find((s) => work[s.id].part === 'raeder') ?? f.services[0]).id;
    if (url.pathname === '/') return html(200, home(f, id, await freeSlots(id)));
    if (url.pathname === '/auftrag') return html(200, order(f, id, await freeSlots(id)));
    if (url.pathname === '/impressum' || url.pathname === '/datenschutz') return html(200, plain(f, url.pathname.slice(1) as 'impressum'));
    if (url.pathname === '/robots.txt') return send(200, 'text/plain', 'User-agent: *\nDisallow: /\n');
    return html(404, plain(f, 'fehlt'));
  } catch (e) {
    console.error(e);
    if (!res.headersSent) json(500, {});
  }
});
if (process.argv[1] === import.meta.filename) server.listen(Number(process.env.PORT) || 3050, process.env.HOSTNAME || '127.0.0.1', () => console.log(`http://localhost:${process.env.PORT || 3050}`));
