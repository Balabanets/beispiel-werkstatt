/** Alles über die Werkstatt, was nicht im Buchungssystem steht. Website und Assistent lesen dieselben Angaben. */
export type Part = 'raeder' | 'oel' | 'bremsen' | 'alles' | 'leuchte';

/** Schlüssel ist die Nummer der Leistung im Buchungssystem; Preis und Dauer kommen von dort */
export const work: Record<number, { part: Part; label: string; includes: string }> = {
  1: { part: 'raeder', label: 'Räder', includes: 'Räder ab und an, Luftdruck eingestellt, Schrauben mit Drehmoment angezogen.' },
  2: { part: 'oel', label: 'Öl und Filter', includes: 'Bis 5 Liter Öl nach Vorgabe des Herstellers, neuer Filter, Altöl nehmen wir mit.' },
  3: { part: 'bremsen', label: 'Bremsen', includes: 'Beläge, Scheiben und Bremsflüssigkeit gemessen. Die Werte bekommen Sie schriftlich.' },
  4: { part: 'alles', label: 'Einmal alles', includes: 'Nach Wartungsplan des Herstellers, mit Eintrag ins digitale Serviceheft. Teile kommen dazu, wir sprechen sie vorher ab.' },
  5: { part: 'leuchte', label: 'Warnleuchte an', includes: 'Eine Stunde Suche mit Diagnosegerät und Messung. Reparieren wir den Fehler danach, ziehen wir diesen Betrag ab.' },
};

export const steps: [title: string, text: string][] = [
  ['Termin aussuchen', 'Online oder am Telefon. Sie bekommen eine Bestätigung und am Tag vorher eine Erinnerung.'],
  ['Auto abstellen', 'Schlüssel an der Annahme abgeben oder in den Kasten neben dem Tor werfen, auch nachts. Umschläge liegen bereit.'],
  ['Anruf abwarten', 'Finden wir mehr, rufen wir an und nennen den Preis. Ohne Ihr Ja reparieren wir nichts.'],
];

export const questions: [question: string, answer: string][] = [
  ['Kann ich auf mein Auto warten?', 'Bei Rädern, Öl und Bremsprüfung ja, im Warteraum steht Kaffee. Bei Inspektion und Fehlersuche rufen wir an, wenn der Wagen fertig ist.'],
  ['Eine Warnleuchte ist an. Was jetzt?', 'Leuchtet sie rot oder blinkt sie, bitte anhalten und anrufen. Bei Gelb können Sie meist noch zu uns fahren, warten Sie damit aber nicht lange.'],
  ['Haben Sie einen Ersatzwagen?', 'Ja, einen Kleinwagen für 25 € am Tag. Bitte zwei Tage vorher telefonisch reservieren.'],
  ['Lagern Sie meine Räder ein?', 'Ja, für 35 € je Saison, gewaschen und beschriftet.'],
  ['Kann ich eigene Teile mitbringen?', 'Nein. Für Teile, die wir selbst besorgen, stehen wir gerade, für mitgebrachte können wir das nicht.'],
  ['Welche Autos nehmen Sie an?', 'Alle gängigen Marken, auch Hybride. Am Hochvoltsystem von Elektroautos arbeiten wir nicht, an Rädern und Bremsen schon.'],
  ['Machen Sie die Hauptuntersuchung?', 'Jeden Mittwoch nimmt ein Prüfingenieur sie bei uns ab. Den Termin dafür bitte am Telefon ausmachen.'],
  ['Wie zahle ich?', 'Mit Karte oder bar bei der Abholung. Firmen zahlen auf Rechnung, auf Wunsch als E-Rechnung.'],
];

export const about = 'Bernd Kolbe hat die Werkstatt 1987 eröffnet, seit 2019 führt sie seine Tochter Jana. Beide haben den Kfz-Meisterbrief und stehen jeden Tag selbst an der Hebebühne. Wer anruft, spricht mit jemandem, der Ihr Auto kennt.';
