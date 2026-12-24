# sternenbrecher

Kinoreifes Weltraum-Actionspiel im Browser: Start aus dem eigenen Hangar, Anflug auf das Claude-Code-Kerlchen (Pixel-Maskottchen) als Borg-Festung, Grabenflug, Finale „Frohes Neues 2027“, danach das schwarze Loch.

## Starten
`npm install`, dann `npm run dev`, dann http://127.0.0.1:5210 (Brave/Chrome). Kein Dauerdienst, nur 127.0.0.1.

## Technik
three.js 0.188 (WebGPU, TSL), TypeScript, Vite. Panzerung, Modelle und Ton werden beim Laden erzeugt, es gibt keine Asset-Dateien.
- `src/panzer.ts` Panzerungstextur und Material, `schiffe.ts` Jäger, Geschütz, Rate Limiter
- `src/hangar.ts`, `himmel.ts` (Anflug, Station), `graben.ts` die drei Szenen, `cockpit.ts` eigene Szene über dem Bild
- `src/kerlchen.ts` Festung und Drohnen in Kerlchen-Form
- `src/effekte.ts` Partikel, Geschosse, Trümmer, `ton.ts` Effekte und Musik, `main.ts` Ablauf und Bildnachbearbeitung

Musik: `public/music/hangar.mp3` und `run.mp3` ersetzen die erzeugte Musik, sobald sie dort liegen (`finale.mp3` ist vorgesehen).

## Prüfen
- `node tools/durchlauf.mjs auto|tasten <bilderordner>` spielt das Stück durch (Dev-Server muss laufen)
- `node tools/foto.mjs <ordner> "name|auto&phase=graben&s=3000&unsterblich|4,9"` macht Bilder und misst die Bildzeit
- `node tools/feuer.mjs` prüft, dass ohne Druck kein Schuss fällt
- Schalter in der Adresse: `auto`, `still` (Autopilot schießt nicht), `phase`, `s` (Startstelle im Graben), `unsterblich`, `fest` (Auflösung nicht senken), `px`, `webgl`

## Daten und Secrets
Keine.

## Deploy
Nur lokal.
