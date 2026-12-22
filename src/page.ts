import { bookingUrl, dayName, euro, openNow, pick, slotLink, type Firm, type Slot } from './booking.ts';
import { car } from './car.ts';
import { about, questions, steps, work } from './firm.ts';

export const esc = (s: unknown) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const DAYS = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];
const tel = (phone: string) => `tel:${phone.replace(/[^+\d]/g, '')}`;

function layout(f: Firm, title: string, description: string, body: string, head = '') {
  return `<!doctype html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="robots" content="noindex">
<meta name="theme-color" content="#4f5f46">
<link rel="icon" href="/icon.svg" type="image/svg+xml">
<link rel="preload" href="/fonts/barlow-condensed-600.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/site.css">
${head}
</head>
<body>
<p class="demo">Beispiel-Website. Diese Werkstatt ist erfunden, Buchung und Assistent funktionieren trotzdem.</p>
<header class="top">
  <a class="sign" href="/">Kolbe <span>&amp;</span> Tochter</a>
  <nav aria-label="Hauptmenü"><a href="/#preise">Preise</a><a href="/#ablauf">Ablauf</a><a href="/#fragen">Fragen</a><a href="/#anfahrt">Anfahrt</a></nav>
  <p class="call"><span>${esc(openNow(f))}</span><a href="${tel(f.phone)}">${esc(f.phone)}</a></p>
</header>
${body}
<footer class="foot">
  <p>${esc(f.name)}, ${esc(f.address)}</p>
  <nav aria-label="Rechtliches"><a href="/impressum">Impressum</a><a href="/datenschutz">Datenschutz</a></nav>
</footer>
</body>
</html>`;
}

/** Der gelbe Auftragszettel unter dem Auto. Wird auch einzeln geladen, wenn man ein anderes Teil antippt. */
export function order(f: Firm, id: number, slots: Slot[]) {
  const s = f.services.find((x) => x.id === id)!;
  const times = pick(slots, 5);
  return `<section class="order" id="auftrag" aria-labelledby="auftrag-titel" data-part="${work[id].part}">
  <div class="what"><h2 id="auftrag-titel" tabindex="-1">${esc(s.name)}</h2><p>${esc(work[id].includes)}</p></div>
  <p class="price"><b>${esc(euro(s.price))}</b><span>${s.duration} Minuten</span></p>
  <div class="times">
    ${times.length ? `<h3>Nächste freie Zeiten</h3>
    <ul>${times.map((t) => `<li><a class="btn" href="${esc(slotLink(id, t))}"><span>${esc(dayName(t.date))}</span> <b>${t.time}</b></a></li>`).join('')}</ul>
    <a href="${esc(slotLink(id))}">Andere Zeit wählen</a>`
    : `<h3>Freie Zeiten sind gerade nicht abrufbar</h3><p>Rufen Sie bitte an: <a href="${tel(f.phone)}">${esc(f.phone)}</a></p>`}
  </div>
</section>`;
}

export function home(f: Firm, id: number, slots: Slot[]) {
  const ld = {
    '@context': 'https://schema.org', '@type': 'AutoRepair', name: f.name, telephone: f.phone, priceRange: '€€', foundingDate: '1987',
    address: { '@type': 'PostalAddress', streetAddress: f.address.split(', ')[0], postalCode: f.address.match(/\d{5}/)?.[0], addressLocality: f.address.split(/\d{5} /)[1], addressCountry: 'DE' },
    openingHoursSpecification: f.hours.flatMap((h, i) => h.split(', ').filter(Boolean).map((x) => ({ '@type': 'OpeningHoursSpecification', dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'][i], opens: x.split('–')[0], closes: x.split('–')[1] }))),
    makesOffer: f.services.map((s) => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name: s.name }, ...(s.price ? { price: s.price / 100, priceCurrency: 'EUR' } : {}) })),
  };
  return layout(f, 'Autowerkstatt in Musterstadt: Festpreise und Termin online | Kolbe & Tochter', 'Reifenwechsel, Ölwechsel, Bremsen, Inspektion und Fehlersuche für alle Marken. Preise und freie Zeiten sehen Sie sofort, der Termin ist in einer Minute gebucht.', `
<main>
<div class="hero">
  <div class="ask">
    <h1>Wo fehlt es Ihrem Auto?</h1>
    <p>Tippen Sie auf das Teil. Sie sehen den Festpreis und die nächsten freien Zeiten in unserer Autowerkstatt in Musterstadt.</p>
  </div>
  <div class="drawing" data-active="${work[id].part}">
    ${car}
    <ul class="parts">${f.services.map((s) => `<li class="at-${work[s.id].part}"><a href="/?leistung=${s.id}#auftrag" data-id="${s.id}" data-part="${work[s.id].part}"${s.id === id ? ' aria-current="true"' : ''}>${esc(work[s.id].label)}</a></li>`).join('')}</ul>
  </div>
</div>
${order(f, id, slots)}

<section class="wide" id="preise">
  <h2>Was es kostet</h2>
  <p class="lead">Festpreise mit Mehrwertsteuer. Was dazukommt, besprechen wir vorher.</p>
  <ul class="prices">${f.services.map((s) => `<li><h3>${esc(s.name)}</h3><p>${esc(work[s.id].includes)}</p><span class="len">${s.duration} Min.</span><b>${esc(euro(s.price))}</b><a href="${esc(slotLink(s.id))}" aria-label="Termin für ${esc(s.name)}">Termin</a></li>`).join('')}</ul>
</section>

<section class="steps" id="ablauf">
  <h2>So läuft es ab</h2>
  <ol>${steps.map(([t, x]) => `<li><h3>${esc(t)}</h3><p>${esc(x)}</p></li>`).join('')}</ol>
</section>

<section class="wide two" id="fragen">
  <div>
    <h2>Häufige Fragen</h2>
    ${questions.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}
  </div>
  <div>
    <h2>Kolbe und Tochter</h2>
    <p>${esc(about)}</p>
  </div>
</section>

<section class="wide two" id="anfahrt">
  <div>
    <h2>Öffnungszeiten</h2>
    <table><tbody>${f.hours.map((h, i) => `<tr><th scope="row">${DAYS[i]}</th><td>${h ? h.split(', ').map((x) => `<span>${esc(x)}</span>`).join(' ') : 'geschlossen'}</td></tr>`).join('')}</tbody></table>
    ${f.closed.length ? `<p class="closed">Geschlossen: ${f.closed.slice(0, 4).map((c) => esc(`${dayName(new Date(c.start_at + 43_200_000).toISOString().slice(0, 10), { day: 'numeric', month: 'long' })}${c.reason ? ` (${c.reason})` : ''}`)).join(', ')}</p>` : ''}
  </div>
  <div>
    <h2>So finden Sie uns</h2>
    <p>${esc(f.address)}. Einfahrt hinter der Bahnbrücke, Parkplätze sind auf dem Hof.</p>
    ${map}
  </div>
</section>
</main>
<div class="chat" id="chat" data-booking="${esc(bookingUrl)}">
  <button class="btn open" type="button" aria-expanded="false" aria-controls="chat-panel">Frage stellen</button>
  <section class="panel" id="chat-panel" role="dialog" aria-labelledby="chat-title" hidden>
    <header><h2 id="chat-title">Fragen Sie den Assistenten</h2><button type="button" class="close" aria-label="Schließen">Schließen</button></header>
    <div class="log" role="log" aria-live="polite" tabindex="0">
      <div class="bot"><p>Guten Tag. Ich bin ein Computerprogramm und kenne Preise, Öffnungszeiten und freie Termine der Werkstatt. Fragen Sie in Ihrer Sprache.</p></div>
      <ul class="ideas"><li><button type="button">Was kostet ein Ölwechsel?</button></li><li><button type="button">Meine Bremsen quietschen</button></li><li><button type="button">Can I wait while you change my tyres?</button></li></ul>
    </div>
    <form><label class="sr" for="chat-text">Ihre Frage</label><textarea id="chat-text" rows="1" maxlength="500" required placeholder="Ihre Frage"></textarea><button class="btn">Senden</button></form>
    <p class="note">Antworten formuliert ein Sprachmodell bei Groq (USA), verbindlich ist die Bestätigung. Bitte keine persönlichen Daten eintippen. <a href="/datenschutz">Datenschutz</a></p>
  </section>
</div>
<script type="module" src="/site.js"></script>`, `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>`);
}

const map = `<svg class="map" viewBox="0 0 560 300" role="img" aria-label="Lageskizze: Beispielweg 27 liegt hinter der Bahnbrücke, von der Hauptstraße aus die erste Straße rechts">
  <path class="road big" d="M-10 236C120 226 300 240 570 206"/>
  <path class="road" d="M330 226C322 160 350 90 440-10"/>
  <path class="road small" d="M120 230C116 160 90 90 60-10M346 128C250 116 170 110 96 92"/>
  <path class="rail" d="M-10 172C160 150 380 190 570 132"/><path class="ties" d="M-10 172C160 150 380 190 570 132"/>
  <path class="bridge" d="M312 158l34-1M316 182l32-1"/>
  <text x="26" y="262">Hauptstraße</text><text x="0" y="0" transform="translate(372 84) rotate(-57)">Beispielweg</text><text x="456" y="136" class="quiet">Bahn</text>
  <path class="pin" d="M420 74h92v34h-92l-14-17z"/><text x="430" y="97" class="on">Nr. 27</text>
</svg>`;

export function plain(f: Firm, which: 'impressum' | 'datenschutz' | 'fehlt') {
  const page = which === 'fehlt'
    ? ['Diese Seite gibt es nicht', '<p><a href="/">Zur Startseite</a></p>']
    : which === 'impressum'
    ? ['Impressum', `<p>${esc(f.name)} ist ein erfundener Betrieb. Diese Website zeigt, wie Festpreise, Online-Termin und Assistent für eine Werkstatt zusammenspielen.</p>
<p>Verantwortlich für dieses Beispiel ist der Betreiber von <a href="https://balabanets.uk/de/impressum">balabanets.uk</a>.</p>`]
    : ['Datenschutz', `<h2>Diese Website</h2><p>Es gibt keine Cookies, keine Zählung von Besuchern und keine Inhalte von anderen Anbietern. Schriften und Karte liegen auf demselben Server. Beim Aufruf verarbeitet der Server Ihre IP-Adresse, um die Seite auszuliefern und Missbrauch zu begrenzen; gespeichert wird sie nicht.</p>
<p>Die Website läuft auf einem eigenen Server in Deutschland. Die Verbindung dorthin geht über das Netz von Cloudflare, Inc., das dabei ebenfalls Ihre IP-Adresse verarbeitet (Art. 6 Abs. 1 lit. f DSGVO: sichere Auslieferung).</p>
<h2>Assistent</h2><p>Nur wenn Sie dem Assistenten schreiben, gehen Ihre Frage und die letzten Nachrichten des Gesprächs an Groq, Inc. in den USA. Dort formuliert ein Sprachmodell die Antwort. Ihre IP-Adresse bekommt Groq nicht. Groq speichert Eingaben nach eigenen Angaben nur bei Störungen oder Verdacht auf Missbrauch, höchstens 30 Tage. Für die Übermittlung gelten Standardvertragsklauseln.</p>
<p>Diese Website speichert das Gespräch nicht, es verschwindet, sobald Sie die Seite schließen. Bitte tippen Sie keine persönlichen Daten ein.</p>
<h2>Online-Termin</h2><p>Die Buchung läuft auf einer eigenen Seite. In diesem Beispiel wird dort nichts gespeichert, was Sie über sich eintippen.</p>
<h2>Verantwortlich und Ihre Rechte</h2><p>Name und Anschrift stehen im <a href="https://balabanets.uk/de/impressum">Impressum von balabanets.uk</a>, Ihre Rechte auf Auskunft, Löschung, Widerspruch und Beschwerde in der <a href="https://balabanets.uk/de/privacy">Datenschutzerklärung</a>, die auch hier gilt.</p>`];
  return layout(f, `${page[0]} | Kolbe & Tochter`, page[0], `<main class="text"><h1>${page[0]}</h1>${page[1]}</main>`);
}
