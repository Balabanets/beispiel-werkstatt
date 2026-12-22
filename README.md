# Beispiel-Website: Werkstatt Kolbe & Tochter

Website einer erfundenen Autowerkstatt. Sie zeigt, wie drei Dinge zusammenspielen, die in kleinen Betrieben meist getrennt laufen:

- **Website:** Besucher tippen am gezeichneten Auto auf das Teil, das Ärger macht, und sehen Festpreis, Dauer und die nächsten freien Zeiten.
- **Online-Termin:** Preise, Öffnungszeiten, Feiertage und freie Zeiten kommen aus dem Buchungssystem [terminbuch](../terminbuch). Gepflegt wird alles an einer Stelle. Fällt es aus, bleibt die Website vollständig und nennt das Telefon.
- **Assistent:** beantwortet Fragen in der Sprache des Kunden und bietet freie Zeiten zum Anklicken an.

## Was den Assistenten zuverlässig macht

Er bekommt nur geprüfte Angaben, und jede Antwort wird kontrolliert, bevor sie erscheint: Preise, Uhrzeiten, Telefonnummern und Links müssen in den Angaben stehen. Tun sie das nicht, fragt die Website einmal nach und zeigt sonst die passende Stelle aus Preisliste oder Fragen. Diagnosen stellt er nicht. Er sagt von sich aus, dass er ein Computerprogramm ist. Ist das Sprachmodell nicht erreichbar oder ausgelastet, sucht die Website selbst die passende Stelle heraus.

## Technik

Node ohne Framework, vom Server fertig ausgelieferte Seiten, ein Skript von 5 KB, das nicht nötig ist: Ohne JavaScript geht alles außer dem Assistenten. Keine Cookies, keine fremden Dienste im Browser, daher kein Cookie-Banner.

```sh
npm install
npm start          # http://localhost:3050, Buchungssystem auf Port 3040 mit DEMO=werkstatt
npm test           # Assistent, Öffnungszeiten, Grenzen
node tests/ui.mjs  # Ablauf im Browser, Barrierefreiheit, Handybreite
node --env-file=.env tests/live.mts  # echte Fragen an das eingetragene Sprachmodell, Antworten zum Durchlesen
docker compose up -d --build         # neben dem Buchungssystem, http://127.0.0.1:3050
```

Einstellungen stehen in `.env.example`.
