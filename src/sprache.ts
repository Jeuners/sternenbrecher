// Englische Fassung (?en, im Netz Standard, dort schaltet ?de auf Deutsch). Das Spiel rechnet überall mit den deutschen Texten, übersetzt wird erst bei der Ausgabe. Fehlt ein Eintrag, meldet die Konsole einen Fehler.
const q = new URLSearchParams(location.search); export const EN = q.has('en') || (!q.has('de') && !['127.0.0.1', 'localhost'].includes(location.hostname));
const W: Record<string, string> = {
  'Flugleitung': 'Flight Control', 'Funke 2': 'Spark Two', 'Funke 3': 'Spark Three',
  'Schiene frei. Schub nach vorn, wenn du bereit bist.': 'Rail is clear. Throttle up when you\'re ready.',
  'Ach du Schreck. Das Kerlchen ist so groß wie ein Mond.': 'Holy smokes. That little guy is the size of a moon.',
  'Drei Generatoren schützen den Graben. Zerstör sie alle!': 'Three generators are shielding the trench. Take them all out!',
  'Da ist der Kern. Du hast nur eine einzige Bombe.': 'There\'s the core. You only have one bomb.',
  'Mach den Computer aus! Vertrau dir selbst!': 'Turn off the computer! Trust yourself!',
  'Jetzt! Bombe los!': 'Now! Drop the bomb!', 'Die Bombe ist drin! Nichts wie raus hier!': 'The bomb is in! Get out of there!',
  'Ja! Wir haben es geschafft!': 'Yes! We did it!', 'Achtung! Da zieht uns etwas rein!': 'Look out! Something is pulling us in!',
  'Achtung! Der Kern wird zum schwarzen Loch! Festhalten!': 'The core is turning into a black hole! Hold on!',
  'Willkommen zurück, Pilot. Frohes neues Jahr!': 'Welcome back, pilot. Happy New Year!', 'Schaut mal, da drüben! Einer lebt noch!': 'Hey, look over there! One of them made it!',
  'Flieg, wohin du willst! Die kommen von überall!': 'Fly wherever you want! They\'re coming from everywhere!', 'Unsere Kreuzer geben uns Deckung!': 'Our cruisers are covering us!',
  'Oh nein. Leute, das Ding guckt uns an!': 'Oh no. Guys, that thing is looking at us!', 'Achtung, die Augen laden auf! Sofort ausweichen!': 'The eyes are charging up! Break away, now!',
  'Oh nein! Der Kreuzer ist explodiert!': 'Oh no! We lost the cruiser!', 'Einer ist weg! Noch zwei!': 'One down! Two to go!', 'Super! Jetzt nur noch einer!': 'Great shot! Just one left!',
  'Der Schild ist unten! Rein in den Graben!': 'The shield is down! Get into the trench!', 'Achtung, da kommen welche! Feuer frei!': 'Here they come! Weapons free!',
  'Deine Raketen sind scharf! Hol sie dir alle auf einmal!': 'Your missiles are hot! Take them all at once!', 'Letzte Welle! Gleich ist der Weg frei!': 'Last wave! We\'re almost through!',
  'Der Weg ist frei! Mir nach!': 'The way is clear! Follow me!', 'Der Graben läuft genau zwischen den Augen. Da müsst ihr rein.': 'The trench runs right between the eyes. That\'s your way in.',
  'Sauber geflogen. Du bist bereit.': 'Nice flying. You\'re ready.', 'Volltreffer! Limit aufgehoben!': 'Direct hit! Limit lifted!', 'Hab ihn! Limit aufgehoben. Der Kern gehört dir.': 'Yes, got him! Limit lifted. The core is all yours.',
  'Achtung, der Weg teilt sich! Links oder rechts?': 'The trench splits up ahead! Left or right?', 'Wow, ist das riesig hier drin!': 'Wow, it\'s huge in here!', 'Vorsicht, jetzt wird es richtig eng!': 'Careful, it\'s getting really tight!',
  'Bleib schön tief! Pass auf die Geschütze auf!': 'Stay low! Watch out for those turrets!', 'Da kommen Kleine! Kurze Stöße, gut zielen!': 'Little ones incoming! Short bursts, aim well!',
  'Achtung, der Limiter ist direkt hinter dir! Bleib in Bewegung!': 'The rate limiter is right behind you! Keep moving!', 'Er zieht vorbei! Jetzt hast du ihn im Visier!': 'He\'s overshooting! Now he\'s in your sights!',
  'Halt still, ich hab ihn!': 'Hold still, I\'ve got him!', 'Da vorne ist der Kern! Gleich sind wir da!': 'There\'s the core up ahead! We\'re almost there!',
  'Kurze Unterweisung. Zieh nach links!': 'Quick flight check. Pull left!', 'Gut. Und jetzt nach rechts!': 'Good. Now to the right!', 'Jetzt nach oben!': 'Now pull up!', 'Und wieder nach unten!': 'And back down!',
  'Sehr gut. Drei Kleine voraus. Hol sie dir!': 'Very good. Three little ones ahead. Go get them!', 'Und jetzt eine Fassrolle!': 'And now, do a barrel roll!',
  'Jetzt oben drüber!': 'Over the top, now!', 'Flieg drunter durch!': 'Fly under it!', 'Achtung, Säulen! Links oder rechts vorbei!': 'Pillars ahead! Go left or right!', 'Da ist ein Tor! Mitten durch!': 'Gate ahead! Right through the middle!', 'Laserzaun! Flieg durch die Lücke!': 'Laser fence! Fly through the gap!',
  '▲ Drüber': '▲ Over', '▼ Drunter': '▼ Under', '◀ Vorbei ▶': '◀ Go around ▶', '▶ Mitten durch ◀': '▶ Through the middle ◀', '▶ Durch die Lücke ◀': '▶ Through the gap ◀', '◀ Tunnel &nbsp;&nbsp;&nbsp; Geschütze ▶': '◀ Tunnel &nbsp;&nbsp;&nbsp; Turrets ▶',
  '◀ Maus nach links oder A': '◀ Mouse left or A', 'Maus nach rechts oder D ▶': 'Mouse right or D ▶', '▲ Maus nach oben oder W': '▲ Mouse up or W', '▼ Maus nach unten oder S': '▼ Mouse down or S', 'Anvisieren, dann Leertaste oder Maustaste': 'Aim, then Space or mouse button', 'Q oder E drücken': 'Press Q or E', '<small>Enter überspringt die Unterweisung</small>': '<small>Enter skips the flight check</small>',
  'Ausweichen!': 'Evade!', 'F oder rechte Maustaste': 'F or right mouse button', 'Flieg in die Lichtsäule': 'Fly into the pillar of light', 'Grüne Pfeile führen zu den Generatoren': 'Green arrows lead to the generators', '<small>Umschalttaste gibt Schub</small>': '<small>Shift for afterburner</small>',
  'Ins Licht zielen, dann B, Leertaste oder Maustaste': 'Aim for the light, then B, Space or mouse button', 'Leertaste, W oder Maustaste halten': 'Hold Space, W or mouse button', 'Noch zu weit weg': 'Still too far away', 'T schaltet den Zielcomputer aus': 'Press T to switch off the targeting computer',
  'Los!': 'Go!', 'Daneben': 'Missed', 'Your context window has been exceeded. Noch ein Versuch, eine Bombe hast du noch.': 'Your context window has been exceeded. One more try, you still have a bomb.', 'Noch ein Anflug': 'One more run',
  'Kontextfenster überschritten': 'Context window exceeded', 'Your context window has been exceeded. Du steigst beim letzten Kontrollpunkt wieder ein.': 'You will resume from the last checkpoint.', 'Weiterfliegen': 'Keep flying',
  'Frohes Neues 2027': 'Happy New Year 2027', 'Festung gesprengt, schwarzes Loch überlebt. Nur das Kerlchen mit dem Hut gibt nicht auf.': 'Fortress destroyed, black hole survived. Only the little guy in the hat won\'t give up.', 'Noch einmal fliegen': 'Fly again',
  'Lädt': 'Loading', 'Ins Cockpit': 'Enter cockpit', 'Start nicht möglich': 'Cannot start',
  'Sternen&shy;brecher': 'Star&shy;breaker', 'Silvester 2026. Eine Festung, groß wie ein Planet, hängt über deiner Basis. Flieg hinein.': 'New Year\'s Eve 2026. A fortress the size of a planet looms over your base. Fly right into it.',
  'Maus oder WASD': 'Mouse or WASD', 'steuern': 'steer', 'Leertaste oder Maustaste': 'Space or mouse button', 'feuern (gedrückt halten für Dauerfeuer)': 'fire (hold for rapid fire)', 'Zielsuchraketen auf alle Markierten': 'homing missiles at all marked targets', 'Umschalttaste': 'Shift', 'Nachbrenner': 'afterburner', 'Q und E': 'Q and E', 'Fassrolle, Tokens prallen ab': 'barrel roll, deflects tokens', 'Ton aus und an': 'sound on and off',
  'SCHILDE': 'SHIELDS', 'ZIELCOMPUTER': 'TARGETING COMPUTER', 'ZIELCOMPUTER AUS': 'COMPUTER OFF', 'BORDZEIT': 'SHIP TIME', 'WILLKOMMEN IM JAHR': 'WELCOME TO', 'GRABENRADAR': 'TRENCH RADAR', 'SCHILDGENERATOREN': 'SHIELD GENERATORS', 'GRABEN OFFEN': 'TRENCH OPEN', 'ANGREIFER': 'HOSTILES', 'START': 'LAUNCH',
  'HINTER DIR': 'BEHIND YOU', 'ABSCHIESSEN': 'SHOOT IT DOWN', 'KERN VORAUS': 'CORE AHEAD', 'AUSWEICHEN': 'EVADE', 'UMKEHREN': 'TURN BACK', 'KURS LIEGT AN': 'ON COURSE', 'TEMPO': 'SPEED', 'VON 3': 'OF 3', 'FROHES NEUES': 'HAPPY NEW YEAR' };
const gemeldet = new Set<string>();
/** Übersetzt einen Text bei der Ausgabe. Zusammengesetztes mit <br> wird Teil für Teil übersetzt. */
export const T = (s: string): string => {
  if (!EN || !s) return s; s = s.replace(/\u00ad/g, '&shy;'); const w = W[s]; if (w) return w; if (s.includes('<br>')) return s.split('<br>').map(T).join('<br>');
  const v = s.replace(/^WELLE (?=\d)/, 'WAVE ').replace(/^SCHUB (?=\d)/, 'THRUST '); if (v === s && !/^[\d.,\s%k]*(m|km|km\/h|[FMTQWE])?$/.test(s) && !gemeldet.has(s)) { gemeldet.add(s); console.error('Übersetzung fehlt:', s); } return v; };
