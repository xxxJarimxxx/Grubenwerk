// Grubenwerk – speichern.js
// Spielstand merken: im Browser (localStorage) und – wenn das Spiel als Claude-Artefakt läuft –
// zusätzlich im eigenen, privaten Speicherplatz. So geht beim Schließen der Seite nichts verloren.

const SPEICHER_SCHLUESSEL = 'grubenwerk-spielstand';
const SPEICHER_VERSION = 1;          // steigt, wenn sich der Aufbau des Spielstands ändert
const AUTOSPEICHERN_ALLE = 30;       // Sekunden

// ---------- Spielstand bauen und auspacken ----------
// Gegrabene Stellen werden als kurzer Text gemerkt: "x,y;x,y,21;..." (dritte Zahl = was dort jetzt liegt, z. B. Kies)
function packeGegraben(liste) {
  return liste.map(g => g.length > 2 && g[2] !== LUFT ? `${g[0]},${g[1]},${g[2]}` : `${g[0]},${g[1]}`).join(';');
}
function entpackeGegraben(text) {
  if (Array.isArray(text)) return text;                 // ältere Form: schon eine Liste
  if (!text) return [];
  return text.split(';').map(s => s.split(',').map(Number));
}

function spielstand() {
  return {
    version: SPEICHER_VERSION, zeit: Date.now(),
    samen, cam: { x: cam.x, y: cam.y, zoom: cam.zoom },
    // fährt er gerade Aufzug, wird er gleich an der Haltestelle gemerkt, zu der es geht
    bergmann: { x: bergmann.x, y: kabine.mitfahrer ? haltY(kabine.ziel) + BLOCK - BERGMANN_HOEHE - 0.01 : bergmann.y, blick: bergmann.blick }, rekord,
    gegraben: packeGegraben(gegraben), hacke: { nr: hacke.nr, haltbarkeit: hacke.haltbarkeit }, rucksack, muenzen,
    leitern, gesetzteLeitern: [...gesetzteLeitern], entdeckt: [...entdeckt],
    fackeln, gesetzteFackeln: [...gesetzteFackeln], lampeNr,
    holz, gebaut: [...gebaut], aufzug: aufzugStand(),
    rucksackNr, lager: [...lager], ofen: { auftraege: ofen.auftraege, uhr: ofen.uhr },
  };
}

function lesbarerStand(g) {
  return g && typeof g === 'object' && g.samen && (g.version || 0) <= SPEICHER_VERSION;
}

// ---------- Im Browser ----------
function ladeLokal() {
  try {
    const g = JSON.parse(localStorage.getItem(SPEICHER_SCHLUESSEL));
    return lesbarerStand(g) ? g : null;
  } catch (e) { return null; }
}
function speichereLokal(text) {
  try { localStorage.setItem(SPEICHER_SCHLUESSEL, text); return true; } catch (e) { return false; }
}

// ---------- Im Claude-Speicher (nur wenn das Spiel als Artefakt läuft) ----------
let wolke = null;                    // der Speicherplatz, sobald er bereit ist
let wolkeSchreibt = false, wolkeNochmal = null;
let standBeimStart = '';             // woran erkennen wir, dass seit dem Start schon gespielt wurde?
function standMarke() { return gegraben.length + '/' + muenzen + '/' + bergmann.x.toFixed(0) + '/' + bergmann.y.toFixed(0); }

async function verbindeWolke() {
  if (!window.claude || typeof window.claude.use !== 'function') return;
  try {
    const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
    if (!db || !user) return;
    const id = await user.id();
    if (!id) return;
    const ort = db.doc('data/users/' + id + '/spielstand');
    const snap = await ort.get();
    if (snap.exists) {
      let g = null;
      try { g = JSON.parse(snap.data().stand); } catch (e) { g = null; }
      const hier = ladeLokal();
      // Der gemerkte Stand ist neuer als der im Browser und hier wurde noch nicht gespielt: übernehmen
      if (lesbarerStand(g) && (!hier || (g.zeit || 0) > (hier.zeit || 0)) && standMarke() === standBeimStart) {
        uebernimmSpielstand(g);
        meldung('Spielstand geladen – Glück auf!', 'gut');
      }
    }
    wolke = ort;                     // erst jetzt schreiben: der alte Stand ist gelesen
  } catch (e) { /* kein Claude-Speicher: der Browser-Speicher reicht */ }
}

function schreibeWolke(text) {
  if (!wolke) return;
  if (wolkeSchreibt) { wolkeNochmal = text; return; }   // immer nur ein Schreiben auf einmal
  wolkeSchreibt = true;
  wolke.set({ stand: text }).catch(() => {}).finally(() => {
    wolkeSchreibt = false;
    if (wolkeNochmal) { const t = wolkeNochmal; wolkeNochmal = null; schreibeWolke(t); }
  });
}

// ---------- Speichern ----------
let speicherUhr = 0, zuletztGespeichert = '';
const gespeichertEl = document.getElementById('gespeichert');
function speichere(zeigen) {
  const stand = spielstand();
  const vergleich = JSON.stringify({ ...stand, zeit: 0 });
  if (vergleich === zuletztGespeichert) return;          // nichts Neues passiert
  zuletztGespeichert = vergleich;
  const text = JSON.stringify(stand);
  const ok = speichereLokal(text);
  schreibeWolke(text);
  if (zeigen && (ok || wolke)) {
    gespeichertEl.classList.remove('zeigen'); void gespeichertEl.offsetWidth;
    gespeichertEl.classList.add('zeigen');
  }
}
function aktualisiereSpeichern(dt) {
  speicherUhr += dt;
  if (speicherUhr >= AUTOSPEICHERN_ALLE) { speicherUhr = 0; speichere(true); }
}
// Beim Weggehen von der Seite (Tab zu, App gewechselt) sofort speichern
addEventListener('pagehide', () => speichere(false));
document.addEventListener('visibilitychange', () => { if (document.hidden) speichere(false); });
