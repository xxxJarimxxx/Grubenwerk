// Grubenwerk – treppen.js
// Treppen und Stützbalken bauen und wieder abbauen, Holz kaufen und der Treppen-Assistent.
// Wie der Bergmann auf einer Treppe schräg läuft, steht in bergmann.js (treppenBoden).

const istTreppe = art => art === TREPPE_RECHTS || art === TREPPE_LINKS;
// So viele Steinbrocken (Stein, Lehm, Fels …) hat er in Rucksack und Lager
const steineImBesitz = () => BAUSTEINE.reduce((s, a) => s + imBesitz(a), 0);

// ---------- Bauen ----------
// Eine Treppe setzen. steigt = 1: steigt nach rechts an, -1: steigt nach links an.
function setzeTreppe(x, y, steigt) {
  if (!kannLeiterHin(x, y)) return false;
  if (holz <= 0) { meldung('Kein Holz mehr! Der Händler verkauft welches.'); return false; }
  const stein = BAUSTEINE.find(a => imBesitz(a) > 0);
  if (stein === undefined) { meldung('Kein Stein! Für jede Stufe brauchst du einen Steinbrocken aus Rucksack oder Lager.'); return false; }
  holz--;
  nimmAusBesitz(stein, 1);
  const art = steigt > 0 ? TREPPE_RECHTS : TREPPE_LINKS;
  setzeBlock(x, y, art);
  gebaut.set(x + ',' + y, art);
  krumelWolke(x * BLOCK + BLOCK / 2, y * BLOCK + BLOCK * 0.75, BLOECKE[STEIN], 6);
  zeigeBaumenue();
  return true;
}

// Taste T kurz: eine Treppe vor dem Bergmann. Ob hoch oder runter, ergibt sich aus dem Platz davor.
function treppeVorne() {
  const b = bergmann, d = b.blick, x = spalteVon(b), f = fussZeile(b), vx = x + d;
  const hier = holeBlock(x, f);
  const frei = (xx, yy) => holeBlock(xx, yy) === LUFT;
  const wahl = [];                                           // mögliche Plätze, der erste passende gewinnt
  if (istTreppe(hier) && (hier === TREPPE_RECHTS) === (d > 0)) wahl.push([vx, f - 1, d]);   // auf der Treppe weiter hoch
  if (istTreppe(hier) && (hier === TREPPE_RECHTS) !== (d > 0)) wahl.push([vx, f + 1, -d]);  // auf der Treppe weiter runter
  if (frei(vx, f) && frei(vx, f + 1)) wahl.push([vx, f + 1, -d]);   // vorne ist ein Loch: Treppe nach unten
  wahl.push([vx, f, d]);                                     // sonst: Treppe nach oben
  wahl.push([vx, f - 1, d]);
  for (const [tx, ty, steigt] of wahl) {
    if (kannLeiterHin(tx, ty)) { setzeTreppe(tx, ty, steigt); return; }
  }
  meldung('Hier ist kein Platz für eine Treppe. Grab vorne erst frei!');
}

// Taste B: ein Stützbalken an der Stelle des Bergmanns – nur unter einer Felsdecke
function setzeStuetze() {
  const b = bergmann, x = spalteVon(b), y = fussZeile(b);
  if (holz <= 0) return meldung('Kein Holz mehr! Der Händler verkauft welches.');
  if (holeBlock(x, y) !== LUFT || !kannLeiterHin(x, y)) return meldung('Hier passt kein Stützbalken hin.');
  if (!istFest(x, y - 1)) return meldung('Ein Stützbalken gehört unter eine Felsdecke.');
  holz--;
  setzeBlock(x, y, STUETZE);
  gebaut.set(x + ',' + y, STUETZE);
  krumelWolke(x * BLOCK + BLOCK / 2, y * BLOCK + 4, { farbe: '#8a5a32', sprenkel: null }, 5);
  zeigeBaumenue();
}

// Wird von graben.js aufgerufen, wenn man eine Treppe oder einen Stützbalken abhackt
function nimmGebautes(x, y) {
  const art = holeBlock(x, y);
  setzeBlock(x, y, LUFT);
  gebaut.delete(x + ',' + y);
  pruefeKies(x, y - 1);
  holz++;
  if (istTreppe(art) && hatPlatzFuer(STEIN)) { legeInRucksack(STEIN); zeigeRucksack(); }
  schwebeText(x * BLOCK + BLOCK / 2, y * BLOCK + 6, '+1 Holz', '#d9a265');
  zeigeBaumenue();
}

// ---------- Holz kaufen (im Händler-Fenster, siehe dorf.js) ----------
function kaufeHolz(anzahl) {
  if (!bezahle(anzahl * HOLZ_PREIS)) return;
  holz += anzahl;
  zeigeBaumenue();
  meldung(anzahl === 1 ? 'Ein Stück Holz gekauft!' : `${anzahl} Stück Holz gekauft!`, true);
}

// ---------- Treppen-Assistent ----------
// Taste T (oder der Treppen-Knopf) gedrückt halten: Der Bergmann gräbt schräg nach unten,
// setzt eine Treppe, läuft hinunter und macht weiter – solange Hacke, Holz und Stein reichen.
const ASSISTENT_NACH = 0.35;           // so lange halten, dann übernimmt der Assistent
let treppeGedrueckt = false, treppeHaltezeit = 0, assistentPause = false;
let assistentLauf = null;              // { x, y } die Treppe, zu der er gerade hinunterläuft
let assistentZiel = null;              // der Block, den der Assistent gerade weghackt (graben.js fragt danach)

function treppeDruck() {
  if (treppeGedrueckt) return;
  treppeGedrueckt = true; treppeHaltezeit = 0; assistentPause = false; assistentLauf = null;
}
function treppeLos() {
  if (!treppeGedrueckt) return;
  if (treppeHaltezeit < ASSISTENT_NACH) treppeVorne();       // kurz gedrückt: eine Treppe
  treppeGedrueckt = false; assistentZiel = null; assistentLauf = null;
  zeigeBaumenue();
}

// Jede Runde der Spielschleife, bevor sich der Bergmann bewegt
function treppenAssistent(e, dt) {
  assistentZiel = null;
  if (!treppeGedrueckt) return;
  treppeHaltezeit += dt;
  if (treppeHaltezeit < ASSISTENT_NACH || assistentPause) return;
  if (treppeHaltezeit - dt < ASSISTENT_NACH) { meldung('Treppen-Assistent: Ich grabe und baue schräg nach unten.', true); zeigeBaumenue(); }
  const b = bergmann, d = b.blick;
  if (!b.amBoden) return;
  // Erst zur zuletzt gebauten Treppe laufen, bis er mitten auf ihr steht
  if (assistentLauf) {
    const mitte = b.x + BERGMANN_BREITE / 2, soll = assistentLauf.x * BLOCK + BLOCK / 2;
    if (spalteVon(b) === assistentLauf.x && fussZeile(b) === assistentLauf.y && Math.abs(mitte - soll) < 4) { assistentLauf = null; return; }
    // Kommt er nicht voran (etwas im Weg)? Dann lieber anhalten.
    assistentLauf.steht = Math.abs(b.x - (assistentLauf.altX ?? -1)) < 0.5 ? (assistentLauf.steht || 0) + dt : 0;
    assistentLauf.altX = b.x;
    if (assistentLauf.steht > 1) { assistentPause = true; return meldung('Der Treppen-Assistent kommt hier nicht weiter.'); }
    e.richtung = mitte < soll ? 1 : -1;
    return;
  }
  const x = spalteVon(b), f = fussZeile(b), vx = x + d;
  // Auf der schrägen Treppe ragt sein Kopf in die Zeile darüber: dort muss vorne auch Platz sein
  const kopfOben = Math.floor(b.y / BLOCK) < f;
  if (kopfOben && istFest(vx, f - 1)) { assistentZiel = { x: vx, y: f - 1 }; return; }
  if (istFest(vx, f)) { assistentZiel = { x: vx, y: f }; return; }          // vorne freigraben
  if (istFest(vx, f + 1)) { assistentZiel = { x: vx, y: f + 1 }; return; }  // schräg darunter freigraben
  const dort = holeBlock(vx, f + 1);
  if (dort === LUFT) {
    if (setzeTreppe(vx, f + 1, -d)) assistentLauf = { x: vx, y: f + 1 };
    else assistentPause = true;                                           // kein Holz oder Stein: Pause bis zum Loslassen
  } else if (istTreppe(dort)) assistentLauf = { x: vx, y: f + 1 };
  else { assistentPause = true; meldung('Hier kann der Assistent nicht weiterbauen.'); }
}

// ---------- Tasten und Knöpfe ----------
addEventListener('keydown', e => {
  if (e.target.closest && e.target.closest('input')) return;
  const k = e.key.toLowerCase();
  if (k === 't' && !e.repeat) treppeDruck();
  if (k === 'b' && !e.repeat) setzeStuetze();
});
addEventListener('keyup', e => { if (e.key.toLowerCase() === 't') treppeLos(); });
addEventListener('blur', () => { treppeGedrueckt = false; assistentZiel = null; });
const treppenKnopf = document.getElementById('bauTreppe');
treppenKnopf.addEventListener('pointerdown', e => { e.preventDefault(); treppenKnopf.setPointerCapture(e.pointerId); treppeDruck(); });
for (const art of ['pointerup', 'pointercancel']) treppenKnopf.addEventListener(art, () => { treppenKnopf.blur(); treppeLos(); });
treppenKnopf.addEventListener('click', e => { if (e.detail === 0) treppeVorne(); });   // mit der Tastatur ausgelöst
document.getElementById('bauStuetze').onclick = e => { e.currentTarget.blur(); setzeStuetze(); };
