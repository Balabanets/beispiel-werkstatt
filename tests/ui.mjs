// Ganzer Ablauf im Browser. Voraussetzung: Buchungssystem mit DEMO=werkstatt auf Port 3040.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { chromium } from 'playwright-core';

const base = 'http://localhost:3051';
const server = spawn('node', ['src/server.ts'], { env: { ...process.env, PORT: '3051' }, stdio: 'inherit' });
for (let i = 0; i < 40; i++) { try { if ((await fetch(`${base}/api/health`)).ok) break; } catch {} await new Promise((r) => setTimeout(r, 200)); }
fs.mkdirSync('shots', { recursive: true });
const axe = fs.readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
const problems = [];
const browser = await chromium.launch({ channel: 'chrome' });
async function open(width, height, o = {}) {
  const p = await (await browser.newContext({ viewport: { width, height }, bypassCSP: true, reducedMotion: 'reduce', ...o })).newPage();
  p.on('pageerror', (e) => problems.push(`JS: ${e.message}`));
  p.on('console', (m) => m.type() === 'error' && problems.push(`Konsole: ${m.text()}`));
  return p;
}
async function look(p, name, full = false) {
  await p.screenshot({ path: `shots/${name}.png`, fullPage: full });
  if (await p.evaluate(() => document.documentElement.scrollWidth) > p.viewportSize().width) problems.push(`${name}: breiter als der Bildschirm`);
  await p.evaluate(axe);
  problems.push(...(await p.evaluate(() => axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] }).then((r) => r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).slice(0, 3)}`)))).map((x) => `${name}: ${x}`));
}
try {
  const p = await open(1440, 900);
  await p.goto(base);
  await look(p, 'start');
  for (const [part, name] of [['bremsen', 'Bremsen prüfen'], ['oel', 'Ölwechsel mit Filter'], ['alles', 'Inspektion'], ['leuchte', 'Fehlersuche'], ['raeder', 'Reifenwechsel, 4 Räder']]) {
    await p.locator(`.parts a[data-part=${part}]`).click();
    await p.getByRole('heading', { level: 2, name }).waitFor();
    assert.equal(await p.locator('.drawing').getAttribute('data-active'), part);
  }
  await p.locator('.car .body').click({ position: { x: 500, y: 120 } }); // auf die Zeichnung selbst
  await p.locator('#auftrag h2', { hasText: 'Inspektion' }).waitFor();
  const link = p.locator('.times .btn').nth(1);
  const time = await link.locator('b').textContent();
  await link.click();
  await p.getByRole('button', { name: 'Termin verbindlich buchen' }).waitFor();
  assert.equal(await p.locator('.times button[aria-pressed=true]').textContent(), time);
  console.log('✓ Teil antippen, Preis sehen, mit fertiger Uhrzeit zur Buchung');

  await p.goto(base);
  await p.getByRole('button', { name: 'Frage stellen' }).click();
  await p.getByRole('button', { name: 'Was kostet ein Ölwechsel?' }).click();
  await p.locator('.bot .btn').first().waitFor();
  assert.match(await p.locator('.bot p').last().textContent(), /89/);
  await p.getByLabel('Ihre Frage').fill('<img src=x onerror=alert(1)> Ersatzwagen?');
  await p.keyboard.press('Enter');
  await p.getByText('Kleinwagen').last().waitFor();
  await look(p, 'chat');
  await p.keyboard.press('Escape');
  await p.getByRole('button', { name: 'Frage stellen' }).waitFor();
  console.log('✓ Assistent antwortet und bietet Zeiten an');

  const still = await open(1200, 800, { javaScriptEnabled: false });
  await still.goto(base);
  await still.getByRole('link', { name: 'Bremsen', exact: true }).click();
  assert.match(await still.locator('#auftrag h2').textContent(), /Bremsen/);
  console.log('✓ Funktioniert ohne JavaScript');

  const phone = await open(360, 740, { isMobile: true, hasTouch: true });
  await phone.goto(`${base}/?leistung=3`);
  await look(phone, 'telefon', true);
  await phone.getByRole('button', { name: 'Frage stellen' }).tap();
  await look(phone, 'telefon-chat');
  for (const x of ['impressum', 'datenschutz', 'gibt-es-nicht']) { await p.goto(`${base}/${x}`); await look(p, x); }
  const sizes = await p.evaluate(async () => { await fetch('/'); return performance.getEntriesByType('resource').length; });
  console.log('✓ Telefon, Impressum, Datenschutz, 404', sizes);
} finally {
  await browser.close();
  server.kill();
}
problems.splice(0, problems.length, ...problems.filter((x) => !/404/.test(x)));
console.log(problems.length ? `\nAuffällig:\n${[...new Set(problems)].join('\n')}` : '\nKeine Auffälligkeiten.');
