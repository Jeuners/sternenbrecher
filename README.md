# Sternenbrecher / Starbreaker

**Play it in your browser (desktop): https://dev.dillenberg.net/starbreaker/**

![Starbreaker title screen](public/og.jpg)

A cinematic space shooter built with three.js (WebGPU, TSL) and TypeScript. Launch from your hangar, fight a free-flight space battle, skim the surface of a fortress the size of a planet, then take a single bomb down the trench. The code and the notes below are in German; the game speaks English and German (`?en` / `?de`).

```
npm install
npm run dev   # http://127.0.0.1:5210/?en
```

Made by [@Jeuner](https://x.com/Jeuner) with Claude Code. Music made with Suno, voices with Pocket TTS, images with ComfyUI.

---

Kinoreifes Weltraum-Actionspiel im Browser: Start aus dem eigenen Hangar, freie Raumschlacht vor dem Claude-Code-Kerlchen (Pixel-Maskottchen) als Borg-Festung, Tiefflug über seine Oberfläche, Grabenflug, Finale „Frohes Neues 2027“, danach das schwarze Loch.

## Starten
`npm install`, dann `npm run dev`, dann http://127.0.0.1:5210 (Brave/Chrome). Kein Dauerdienst, nur 127.0.0.1.

## Technik
three.js 0.188 (WebGPU, TSL), TypeScript, Vite. Modelle, Grundpanzerung und Effektklänge entstehen beim Laden. Dateien sind Musik, Stimmen und die Fotobilder in `public/bilder`.
- `src/panzer.ts` Panzerungstextur und Material, `schiffe.ts` Jäger, Geschütz, Rate Limiter
- `src/hangar.ts`, `himmel.ts` (Anflug, Station), `graben.ts` die drei Szenen, `cockpit.ts` eigene Szene über dem Bild
- `src/freiflug.ts` freier Flug (Gieren, Nicken, weiche Grenze), Gegnerverhalten, Trümmerfeld; `flaeche.ts` Oberfläche mit Generatoren und Kollision
- `src/bogen.ts` Kurven und Weite des Grabens
- `src/kerlchen.ts` Festung und Drohnen in Kerlchen-Form
- `src/explosion.ts` Volumenfeuer (Raymarching, 3D-Rauschen), Splitter, Schweife, Plasmaring, kleine Feuerbälle fürs Gefecht; `kugel.ts` Kern im Schacht
- `src/feuerwerk.ts` Silvesterfeuerwerk um den Schriftzug
- `src/raketen.ts` Zielsuchraketen, `src/augenstrahl.ts` Augenangriff der Festung
- `src/finale.ts` Zerlegung der Festung in Bruchstücke, Kamerafahrten, Schriftzug, Sog; `loch.ts` schwarzes Loch (Lichtablenkung je Bildpunkt) und Erde
- `src/effekte.ts` Partikel, Geschosse, Trümmer, `ton.ts` Effekte und Musik, `main.ts` Ablauf und Bildnachbearbeitung

Musik: `public/music/musik.mp3` („Aurora Breakthrough“, Suno, 43,6 s, 134,98 bpm). `STUECK` in `src/ton.ts` enthält die mit `tools/musik.py` gemessenen Stellen: „Los!“ liegt auf dem Einschlag (21,30 s), der Szenenwechsel auf dem Schlagzeugeinsatz (23,08 s), der Countdown zählt alle zwei Schläge. Danach Schleife 5,299 bis 33,747 s. Bei einem neuen Stück neu vermessen, Prüfung mit `node tools/takt.mjs`.
`public/music/graben.mp3` („Aurora Breaker“, Suno, 110 s, 135,04 bpm) läuft im Graben, Stellen in `GRABENSTUECK`: Einstieg 16,12 s, Rate Limiter taucht auf 37,45 s, fliegt über dich 48,11 s, Spannungspause am Kern 62,33 s, großer Einschlag 78,33 s = Explosion.
Countdown-Stimme: `tools/countdown.py` (tiefer gelegt, gedoppelt, Hall).

## Fotobilder
Erzeugt mit ComfyUI (Skill `comfyui-h3-image`), danach aufbereitet: `tools/cockpit.py` stellt das Cockpit frei, `tools/textur.py` macht nahtlose Panzerung mit Normalen (`wand1`, `wand2`, `boden`, `brand`, `jaeger`), `tools/erde.py` stellt die Erde frei, `tools/leute.py` die Hangarcrew vor Grün. `nebel.webp` liegt dreimal um den Himmel (`nebel` in `himmel.ts`).

## Steuerung
Maus, WASD oder Pfeiltasten zielen, linke Maustaste/Leertaste feuert, F oder rechte Maustaste startet Raketen (Ladezeit 6,5 s), Umschalt Nachbrenner (freier Flug und Graben), M Ton, Q/E Rolle, T Zielcomputer, B Bombe, Enter überspringt Unterweisung, Finale (nach dem Schriftzug) und Lochflug. Gamepad: linker Stick, A/RT Feuer, LT Nachbrenner, Y Raketen, B Bombe, X Zielcomputer, LB/RB Rolle, Start = Enter.

## Ablauf im All
Unterweisung → drei Angriffswellen (5, 7, 9; `kampf`) → Augenangriff (drei Schüsse auf den Spieler, einer auf einen Kreuzer; `augenAngriff`) → Countdown und Sturzflug. Ab der ersten Welle fliegt man frei in alle Richtungen (`flug.an`), Pfeile am Bildrand und das Radar zeigen Gegner außerhalb des Blicks. Schild fällt hier nie unter 15.

## Oberfläche
`flaeche`: drei Schildgeneratoren in beliebiger Reihenfolge zerstören, dann öffnet sich der Graben und der Einflug läuft von selbst, sobald man nahe der Lichtsäule ist. Nach 110 s hilft die Staffel mit. Schild fällt nicht unter 15. Bauwerke liegen für Kollisionen in einem Raster (`stoss`, `drin`, `hoehe`).

## Ablauf nach dem Graben
`kern` (Bombenfenster 9,6 bis 13,2 s, ohne Zielcomputer ruhiger und mit größerem Trefferfeld) → `bombe` → `finale` (Knall auf Musik 78,33 s, Stille davor `STILLE`, Zeiten `Finale.TEXT`/`Finale.SOG`) → `loch` (`Loch.DAUER`, Musik von halbem auf normales Tempo) → `erde`. Fehlschuss führt direkt zurück zu `kern`.

## Prüfen
- `node tools/durchlauf.mjs ganz|ende|daneben|schuss|loch <bilderordner>`: Gesamtdurchlauf (gut 4 min), Treffer, Fehlschuss, Schuss per Taste, Lochflug
- `node tools/pad.mjs` nachgebildetes Gamepad, `node tools/neustart.mjs <bilderordner>` Überspringen und Neustart
- `node tools/durchlauf.mjs auto|graben|tasten <bilderordner>` spielt das Stück durch (Dev-Server muss laufen)
- `node tools/foto.mjs <ordner> "name|auto&phase=graben&s=3000&unsterblich|4,9"` macht Bilder und misst die Bildzeit
- `node tools/feuer.mjs` prüft in Raum, Oberfläche und Graben, dass ohne Druck kein Schuss fällt, dazu die freie Lenkung
- `node tools/bildzeit.mjs` misst einen ganzen Flug in Full HD, Bildzeit je Abschnitt
- `node tools/aufnahme.mjs <ausgabe.mp4> [saat=7] [teil=1/3 laenge=288]` nimmt das ganze Spiel Bild für Bild mit angehaltener Uhr in Full HD mit 60 Bildern und Ton auf, `probe` zeigt nur den Verlauf. Gespielt wird mit `?mensch` (Autopilot mit Reaktionszeit, träger Hand, Feuerstößen). Gleiche Saat = gleicher Flug. Gegen festen Build laufen lassen (`BASIS`). Ergebnisse in `~/videos/sternenbrecher`.
- `tools/film.sh <ausgabe.mp4> <saat> <sekunden> [en]` macht daraus in einem Zug ein fertiges Video (Aufnahme in drei Läufen, Ton auf -14 LUFS, Prüfung), rund 12 min. Vorher bauen und `npx vite preview --port 5211` starten.
- Schalter in der Adresse: `auto`, `still` (Autopilot schießt nicht), `phase`, `s` (Startstelle im Graben), `unsterblich`, `fest` (Auflösung nicht senken), `px`, `webgl`, `geuebt` (ohne Unterweisung), `augen` (direkt zum Augenangriff)
- `BASIS=http://127.0.0.1:5211` lenkt alle Prüfungen auf einen anderen Server, z. B. `npx vite preview --port 5211` mit festem Build

## Daten und Secrets
Keine.

## Deploy
Seit 2026-12-25 öffentlich: https://dev.dillenberg.net/starbreaker/ (Cloudflare Pages, statisch, dort Englisch, `?de` schaltet auf Deutsch). Deploy mit `./deploy-dev.sh`, das ruft das gemeinsame Skript in `~/projects/hgod-sand` auf, weil jeder Deploy den ganzen Stand von dev ersetzt. Danach alle URLs aus `__deploys.json` prüfen.

## Ablauf im Graben
Die Spiellogik rechnet mit einer geraden Strecke. `src/bogen.ts` biegt beim Zeichnen alles in der Szene (`uBieg`, Eingriff in `setupPositionView`); was auf der CPU ins Bild gerechnet wird (Kamera, Marken, Lichter), geht durch `bieg()`. `ABSCHNITTE` legt fest, wo der Graben weit, eng, geteilt oder eine Halle ist. An den Gabelungen (2800 bis 3900, 9950 bis 11050) führt links ein Tunnel mit Balken, rechts der offene Weg mit Säulen und Geschützen.

Anfangs nur Querbalken (die ersten vier mit Ansage), in weiten Abschnitten Säulenwälder, später Tore, ab 7200 gemischt. Von 8160 bis 10080 ist der Graben ein geschlossener Tunnel mit Laserzäunen, deren Lücke wandert. Kontrollpunkte bei 2700, 5400, 7900. Rate Limiter ab 4500. Stellschrauben: `wahl` in `src/graben.ts`, `WELLEN` und `UEBUNG` in `src/main.ts`.

## Sprache
`public/stimmen/*.mp3`, erzeugt mit `tools/stimmen.py` (Pocket TTS lokal, mitgelieferte Stimmen: Flugleitung juergen, Funke 2 marius, Funke 3 azelma). Pocket TTS verspricht sich oft: neue Zeilen mehrfach erzeugen und mit `whisper-cli` gegenhören.

## Englisch
`?en` schaltet auf Englisch („Starbreaker“). Wörterbuch in `src/sprache.ts`, übersetzt wird erst bei der Ausgabe; fehlt ein Text, meldet die Konsole einen Fehler. Stimmen in `public/stimmen/en`, erzeugt mit `tools/stimmen_en.py F|2|3|zahlen` (Flugleitung charles, Funke 2 marius, Funke 3 azelma, Countdown javert) und per Whisper geprüft.
