# sternenbrecher

Kinoreifes Weltraum-Actionspiel im Browser: Start aus dem eigenen Hangar, Anflug auf das Claude-Code-Kerlchen (Pixel-Maskottchen) als Borg-Festung, Grabenflug, Finale „Frohes Neues 2027“, danach das schwarze Loch.

## Starten
`npm install`, dann `npm run dev`, dann http://127.0.0.1:5210 (Brave/Chrome). Kein Dauerdienst, nur 127.0.0.1.

## Technik
three.js 0.188 (WebGPU, TSL), TypeScript, Vite. Panzerung, Modelle und Ton werden beim Laden erzeugt, nur Musik und Stimmen sind Dateien.
- `src/panzer.ts` Panzerungstextur und Material, `schiffe.ts` Jäger, Geschütz, Rate Limiter
- `src/hangar.ts`, `himmel.ts` (Anflug, Station), `graben.ts` die drei Szenen, `cockpit.ts` eigene Szene über dem Bild
- `src/kerlchen.ts` Festung und Drohnen in Kerlchen-Form
- `src/finale.ts` Zerlegung der Festung in Klötze, Feuerbälle, Schriftzug, Sog; `loch.ts` schwarzes Loch (Lichtablenkung je Bildpunkt) und Erde
- `src/effekte.ts` Partikel, Geschosse, Trümmer, `ton.ts` Effekte und Musik, `main.ts` Ablauf und Bildnachbearbeitung

Musik: `public/music/musik.mp3` („Aurora Breakthrough“, Suno, 43,6 s, 134,98 bpm). `STUECK` in `src/ton.ts` enthält die mit `tools/musik.py` gemessenen Stellen: „Los!“ liegt auf dem Einschlag (21,30 s), der Szenenwechsel auf dem Schlagzeugeinsatz (23,08 s), der Countdown zählt alle zwei Schläge. Danach Schleife 5,299 bis 33,747 s. Bei einem neuen Stück neu vermessen, Prüfung mit `node tools/takt.mjs`.
`public/music/graben.mp3` („Aurora Breaker“, Suno, 110 s, 135,04 bpm) läuft im Graben, Stellen in `GRABENSTUECK`: Einstieg 16,12 s, Rate Limiter taucht auf 37,45 s, fliegt über dich 48,11 s, Spannungspause am Kern 62,33 s, großer Einschlag 78,33 s = Explosion.
Countdown-Stimme: `tools/countdown.py` (tiefer gelegt, gedoppelt, Hall).

## Steuerung
Maus oder Pfeiltasten zielen, Maustaste/Leertaste feuert, Q/E Rolle, T Zielcomputer, B Bombe, Enter überspringt Unterweisung, Finale (nach dem Schriftzug) und Lochflug. Gamepad: linker Stick, A/RT Feuer, B Bombe, X Zielcomputer, LB/RB Rolle, Start = Enter.

## Ablauf nach dem Graben
`kern` (Bombenfenster 9,6 bis 13,2 s, ohne Zielcomputer ruhiger und mit größerem Trefferfeld) → `bombe` → `finale` (Knall auf Musik 78,33 s, Stille davor `STILLE`, Zeiten `Finale.TEXT`/`Finale.SOG`) → `loch` (`Loch.DAUER`, Musik von halbem auf normales Tempo) → `erde`. Fehlschuss führt direkt zurück zu `kern`.

## Prüfen
- `node tools/durchlauf.mjs ganz|ende|daneben|schuss|loch <bilderordner>`: Gesamtdurchlauf (rund 170 s), Treffer, Fehlschuss, Schuss per Taste, Lochflug
- `node tools/pad.mjs` nachgebildetes Gamepad, `node tools/neustart.mjs <bilderordner>` Überspringen und Neustart
- `node tools/durchlauf.mjs auto|graben|tasten <bilderordner>` spielt das Stück durch (Dev-Server muss laufen)
- `node tools/foto.mjs <ordner> "name|auto&phase=graben&s=3000&unsterblich|4,9"` macht Bilder und misst die Bildzeit
- `node tools/feuer.mjs` prüft, dass ohne Druck kein Schuss fällt
- Schalter in der Adresse: `auto`, `still` (Autopilot schießt nicht), `phase`, `s` (Startstelle im Graben), `unsterblich`, `fest` (Auflösung nicht senken), `px`, `webgl`

## Daten und Secrets
Keine.

## Deploy
Nur lokal.

## Ablauf im Graben
Bis 2700 nur Querbalken (die ersten vier mit Ansage), bis 3900 nur Säulen, bis 5400 beides, dann Tore, ab 7200 alles gemischt. Kontrollpunkte bei 2700, 5400, 7900. Rate Limiter ab 4500. Stellschrauben: `wahl` in `src/graben.ts`, `WELLEN` und `UEBUNG` in `src/main.ts`.

## Sprache
`public/stimmen/*.mp3`, erzeugt mit `tools/stimmen.py` (Pocket TTS lokal, mitgelieferte Stimmen: Flugleitung juergen, Funke 2 marius, Funke 3 azelma). Pocket TTS verspricht sich oft: neue Zeilen mehrfach erzeugen und mit `whisper-cli` gegenhören.
