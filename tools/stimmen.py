"""Erzeugt den Funkverkehr mit Pocket TTS (lokal). Aufruf: ~/projects/lilly-beyond-talk/.venv/bin/python tools/stimmen.py [name ...]
Nur mitgelieferte Stimmen, keine geklonte. Zahlen werden am Stück gesprochen und an den Pausen getrennt."""
import difflib, re, subprocess, sys, tempfile, os, numpy as np, scipy.io.wavfile as wav
from pocket_tts import TTSModel
HOERT = 'de'
SPRECHER = {'F': 'juergen', '2': 'marius', '3': 'azelma'}
TEXTE = {
 'position': ('F', 'Alle Maschinen auf Position. Das ist keine Übung.'),
 'schiene': ('F', 'Schiene frei. Schub nach vorn, wenn du bereit bist.'),
 'zahlen': ('F', 'Fünf! ... Vier! ... Drei! ... Zwei! ... Eins! ... Los!'),
 'schreck': ('2', 'Ach du Schreck. Das Kerlchen ist so groß wie ein Mond.'),
 'guckt': ('3', 'Oh nein. Leute, das Ding guckt uns an!'),
 'augen': ('F', 'Der Graben läuft genau zwischen den Augen. Da müsst ihr rein.'),
 'tief': ('2', 'Bleib schön tief! Pass auf die Geschütze auf!'),
 'kleine': ('3', 'Da kommen Kleine! Kurze Stöße, gut zielen!'),
 'limiter': ('2', 'Achtung, der Limiter ist direkt hinter dir! Bleib in Bewegung!'),
 'visier': ('3', 'Er zieht vorbei! Jetzt hast du ihn im Visier!'),
 'stillhalten': ('3', 'Halt still, ich hab ihn!'),
 'treffer': ('2', 'Volltreffer! Limit aufgehoben!'),
 'habihn': ('2', 'Hab ihn! Limit aufgehoben. Der Kern gehört dir.'),
 'kern': ('2', 'Da vorne ist der Kern! Gleich sind wir da!'),
 'u_links': ('F', 'Kurze Unterweisung. Zieh nach links!'),
 'u_rechts': ('F', 'Gut. Und jetzt nach rechts!'),
 'u_hoch': ('F', 'Jetzt nach oben!'),
 'u_runter': ('F', 'Und wieder nach unten!'),
 'u_feuer': ('F', 'Sehr gut. Drei Kleine voraus. Hol sie dir!'),
 'u_rolle': ('F', 'Und jetzt eine Fassrolle!'),
 'u_fertig': ('F', 'Sauber geflogen. Du bist bereit.'),
 'drueber': ('F', 'Jetzt oben drüber!'),
 'drunter': ('F', 'Flieg drunter durch!'),
 'saeulen': ('F', 'Achtung, Säulen! Links oder rechts vorbei!'),
 'tor': ('F', 'Da ist ein Tor! Mitten durch!'),
 'laser': ('F', 'Laserzaun! Flieg durch die Lücke!'),
 'rakete': ('F', 'Deine Raketen sind scharf! Hol sie dir alle auf einmal!'),
 'auge_laden': ('F', 'Achtung, die Augen laden auf! Sofort ausweichen!'),
 'auge_weg': ('2', 'Oh nein! Der Kreuzer ist explodiert!'),
 'w_eins': ('2', 'Achtung, da kommen welche! Feuer frei!'),
 'w_zwei': ('F', 'Gut so! Da kommt die nächste Welle!'),
 'w_drei': ('F', 'Letzte Welle! Gleich ist der Weg frei!'),
 'w_flotte': ('3', 'Unsere Kreuzer geben uns Deckung!'),
 'w_frei': ('F', 'Der Weg ist frei! Mir nach!'),
 'frei': ('F', 'Flieg, wohin du willst! Die kommen von überall!'),
 'fl_start': ('F', 'Drei Generatoren schützen den Graben. Zerstör sie alle!'),
 'fl_eins': ('2', 'Einer ist weg! Noch zwei!'),
 'fl_zwei': ('3', 'Super! Jetzt nur noch einer!'),
 'fl_auf': ('F', 'Der Schild ist unten! Rein in den Graben!'),
 'gabel': ('F', 'Achtung, der Weg teilt sich! Links oder rechts?'),
 'halle': ('3', 'Wow, ist das riesig hier drin!'),
 'eng': ('2', 'Vorsicht, jetzt wird es richtig eng!'),
 'k_eine': ('F', 'Da ist der Kern. Du hast nur eine einzige Bombe.'),
 'k_aus': ('2', 'Mach den Computer aus! Vertrau dir selbst!'),
 'k_jetzt': ('F', 'Jetzt! Bombe los!'),
 'k_drin': ('F', 'Die Bombe ist drin! Nichts wie raus hier!'),
 'f_jubel': ('F', 'Ja! Wir haben es geschafft!'),
 's_sog': ('3', 'Achtung! Da zieht uns etwas rein!'),
 's_loch': ('F', 'Achtung! Der Kern wird zum schwarzen Loch! Festhalten!'),
 'e_zurueck': ('F', 'Willkommen zurück, Pilot. Frohes neues Jahr!'),
 'e_klein': ('2', 'Schaut mal, da drüben! Einer lebt noch!'),
}
norm = lambda s: re.sub(r'[^a-zäöüß ]', '', s.lower()).split()
def hoeren(l, sr):
    d = tempfile.mkdtemp(); fs = []
    for i, a in enumerate(l):
        r, f = f'{d}/r{i}.wav', f'{d}/{i}.wav'; wav.write(r, sr, (a / np.abs(a).max() * 30000).astype(np.int16)); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', r, '-af', 'adelay=250,apad=pad_dur=0.4', '-ar', '16000', f], check=True); fs.append(f)
    subprocess.run(['whisper-cli', '-m', os.path.expanduser('~/models/whisper/ggml-large-v3-turbo.bin'), '-l', HOERT, '-nt', '-np', '-otxt', *fs], capture_output=True); return [open(f + '.txt').read().strip() for f in fs]
def schreibe(name, a, sr):
    a = a / max(1e-6, np.abs(a).max()) * .9
    with tempfile.NamedTemporaryFile(suffix='.wav', delete=False) as f: pass
    wav.write(f.name, sr, (a * 32767).astype(np.int16))
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f.name, '-ac', '1', '-b:a', '80k', f'public/stimmen/{name}.mp3'], check=True); os.unlink(f.name)
def stuecke(a, sr, luecke=.13):
    n = int(sr * .01); e = np.array([np.sqrt((a[i:i + n] ** 2).mean()) for i in range(0, len(a) - n, n)]); laut = e > e.max() * .045; l = []; an = None; still = 0
    for i, x in enumerate(laut):
        if x: an = i if an is None else an; still = 0; ende = i
        elif an is not None:
            still += 1
            if still * .01 > luecke: l.append((an, ende)); an = None
    if an is not None: l.append((an, ende))
    return [a[max(0, (s - 3) * n):(t + 7) * n] for s, t in l if t - s > 8]
if __name__ == '__main__':
    m = TTSModel.load_model(language='german_24l'); sr = m.sample_rate; st = {k: m.get_state_for_audio_prompt(v) for k, v in SPRECHER.items()}
    for name, (wer, text) in TEXTE.items():
        if len(sys.argv) > 1 and name not in sys.argv[1:]: continue
        if name != 'zahlen': l = [m.generate_audio(st[wer], text).numpy() for _ in range(3)]; t = hoeren(l, sr); q = [difflib.SequenceMatcher(None, norm(text), norm(x)).ratio() for x in t]; i = int(np.argmax(q)); schreibe(name, l[i], sr); print(name, round(q[i], 2), t[i], flush=True); continue
        for versuch in range(8):
            t = stuecke(m.generate_audio(st[wer], text).numpy(), sr); print('zahlen: Teile', len(t), [round(len(x) / sr, 2) for x in t], flush=True)
            if len(t) == 6: [schreibe(k, x, sr) for k, x in zip(['z5', 'z4', 'z3', 'z2', 'z1', 'los'], t)]; break
