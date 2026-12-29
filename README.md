# Geo Quiz (geoquizzer.de)

Statische Seite für GitHub Pages, ohne Build-Schritt.

- `index.html` – Seitenstruktur (HTML)
- `style.css` – Aussehen
- `app.js` – App-Logik (alle Quizze)
- `daten/` – Daten: `flaggen.js` (Länderdaten), `flaggen-svg.js` (Flaggen-Grafiken, werden im Hintergrund nachgeladen), `karte.js` (Weltkarte, Nachbarländer), `umrisse.js` (genaue Umrisse fürs Mystery-Land, werden im Hintergrund nachgeladen), `duell.js` (Duell-Werte), `en.js` (Übersetzungen)
- `impressum.html` – Impressum und Datenschutz
- `robots.txt`, `sitemap.xml`, `og.png`, Icons – für Suchmaschinen und Vorschaubilder

Hinweis: Die Dateien werden mit `?v=…` eingebunden. Nach einer Änderung an einer Datei die Nummer in `index.html` ändern, damit Browser die neue Version laden.

Der Stand vor der Aufteilung (alles in einer Datei) liegt im Commit `92b5682`.
