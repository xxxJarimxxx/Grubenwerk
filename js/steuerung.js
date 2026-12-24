// Grubenwerk – steuerung.js
// Maus, Finger, Mausrad, Tastatur, Fingertasten und die Knöpfe in der Leiste.

// ---------- Ziehen mit Maus oder Finger, Zoomen mit zwei Fingern ----------
const finger = new Map();
let pinchAbstand = 0, pinchMitte = null, tippStart = null, tippGueltig = false;
function lage(e) { const r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
function pinch() {
  const [a, b] = [...finger.values()];
  return { abstand: Math.hypot(a.x - b.x, a.y - b.y), mitte: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } };
}
function zeigerAuf(sx, sy) {
  const w = bildschirmZuWelt(sx, sy);
  zeiger = { x: Math.floor(w.x / BLOCK), y: Math.floor(w.y / BLOCK) };
  zeigeInfo();
}

// Wo liegt dieser Bildschirmpunkt in der Welt (als Block)?
function blockBei(sx, sy) { const w = bildschirmZuWelt(sx, sy); return { x: Math.floor(w.x / BLOCK), y: Math.floor(w.y / BLOCK) }; }

canvas.addEventListener('pointerdown', e => {
  canvas.setPointerCapture(e.pointerId);
  finger.set(e.pointerId, lage(e));
  canvas.classList.add('ziehen');
  if (finger.size === 1) { tippStart = lage(e); tippGueltig = true; } else tippGueltig = false;
  // Maus oder Finger auf einem Block direkt neben dem Bergmann: festhalten = graben
  const z = blockBei(tippStart.x, tippStart.y);
  tippZiel = finger.size === 1 && istGrabbar(z.x, z.y) ? z : null;
  if (finger.size === 2) { const p = pinch(); pinchAbstand = p.abstand; pinchMitte = p.mitte; }
});
canvas.addEventListener('pointermove', e => {
  const p = lage(e);
  if (!finger.has(e.pointerId)) {                         // Maus nur bewegt: Block anzeigen
    if (e.pointerType === 'mouse') zeigerAuf(p.x, p.y);
    return;
  }
  const vorher = finger.get(e.pointerId);
  finger.set(e.pointerId, p);
  if (tippGueltig && Math.hypot(p.x - tippStart.x, p.y - tippStart.y) > 8) { tippGueltig = false; tippZiel = null; }
  if (finger.size === 1 && !tippZiel) {
    freieSicht = 3;                                       // nach dem Ziehen 3 Sekunden frei umsehen
    cam.x -= (p.x - vorher.x) / cam.zoom; cam.y -= (p.y - vorher.y) / cam.zoom;
    kameraBegrenzen();
  } else if (finger.size === 2) {
    const s = pinch();
    cam.x -= (s.mitte.x - pinchMitte.x) / cam.zoom; cam.y -= (s.mitte.y - pinchMitte.y) / cam.zoom;
    if (pinchAbstand > 0) zoomeBei(s.mitte.x, s.mitte.y, s.abstand / pinchAbstand);
    pinchAbstand = s.abstand; pinchMitte = s.mitte;
    kameraBegrenzen();
  }
});
function fingerWeg(e) {
  if (tippGueltig && finger.size === 1) {               // Antippen: Leiter setzen oder Block anzeigen
    const p = lage(e), z = blockBei(p.x, p.y);
    if (!tippeZumBauen(z.x, z.y)) zeigerAuf(p.x, p.y);
  }
  finger.delete(e.pointerId);
  tippZiel = null;
  if (finger.size < 2) pinchAbstand = 0;
  if (finger.size === 0) canvas.classList.remove('ziehen');
}
canvas.addEventListener('pointerup', fingerWeg);
canvas.addEventListener('pointercancel', fingerWeg);
canvas.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && !finger.size) { zeiger = null; zeigeInfo(); } });

canvas.addEventListener('wheel', e => {
  e.preventDefault();
  const p = lage(e);
  if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY) * 2) zoomeBei(p.x, p.y, Math.exp(-e.deltaY * 0.01));
  else if (e.shiftKey) zoomeBei(p.x, p.y, Math.exp(-e.deltaY * 0.0015));
  else { freieSicht = 3; cam.y += e.deltaY / cam.zoom; kameraBegrenzen(); }   // Mausrad: umsehen
}, { passive: false });

// ---------- Tastatur: Pfeiltasten oder A/D laufen, W, Pfeil hoch oder Leertaste springen ----------
// Gegen eine Wand laufen = seitlich graben, Pfeil runter oder S = nach unten graben,
// Pfeil hoch oder W unter einer Felsdecke = nach oben graben,
// runter und seitlich zusammen = schräg nach unten graben
const tasten = new Set();
const SPIELTASTEN = ['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd', ' '];
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') return;
  const k = e.key.toLowerCase();
  if (SPIELTASTEN.includes(k)) { tasten.add(k); e.preventDefault(); }
  if (k === 'home') zumBergmann();
  if (k === 'e') { if (offenerLaden) schliesseLaden(); else if (naheTuer) oeffneLaden(naheTuer); }
  if (k === 'escape' && offenerLaden) schliesseLaden();
  if (k === 'l' && !e.repeat) schalteLeiterBau();
  if (k === 'f' && !e.repeat) fackelAmBergmann();
  if (k === '+') zoomeBei(W / 2, H / 2, 1.25);
  if (k === '-') zoomeBei(W / 2, H / 2, 0.8);
});
addEventListener('keyup', e => tasten.delete(e.key.toLowerCase()));
addEventListener('blur', () => { tasten.clear(); fingerTasten.clear(); });

// ---------- Fingertasten auf dem Handy ----------
// Solange ein Finger auf der Taste liegt, ist sie gedrückt.
const fingerTasten = new Set();
for (const [id, name] of [['tLinks', 'links'], ['tRechts', 'rechts'], ['tSprung', 'sprung'], ['tGraben', 'runter']]) {
  const knopf = document.getElementById(id);
  const los = e => { e.preventDefault(); knopf.setPointerCapture(e.pointerId); fingerTasten.add(name); knopf.classList.add('an'); };
  const aus = () => { fingerTasten.delete(name); knopf.classList.remove('an'); };
  knopf.addEventListener('pointerdown', los);
  knopf.addEventListener('pointerup', aus);
  knopf.addEventListener('pointercancel', aus);
  knopf.addEventListener('contextmenu', e => e.preventDefault());
}
// Wer den Bildschirm mit dem Finger berührt, bekommt die Fingertasten angezeigt
addEventListener('pointerdown', e => { if (e.pointerType === 'touch') document.body.classList.add('finger'); }, true);

// Was der Spieler gerade will: laufen (-1, 0, 1), springen und nach unten graben
function eingabe() {
  const links = tasten.has('arrowleft') || tasten.has('a') || fingerTasten.has('links');
  const rechts = tasten.has('arrowright') || tasten.has('d') || fingerTasten.has('rechts');
  const springen = tasten.has('arrowup') || tasten.has('w') || tasten.has(' ') || fingerTasten.has('sprung');
  const runter = tasten.has('arrowdown') || tasten.has('s') || fingerTasten.has('runter');
  const richtung = (rechts ? 1 : 0) - (links ? 1 : 0);
  if (richtung || springen || runter) freieSicht = 0;    // wer läuft, will den Bergmann sehen
  return { richtung, springen, runter };
}

// ---------- Knöpfe ----------
const samenEl = document.getElementById('samen');
function zumBergmann() { kameraStart(); kameraBegrenzen(); }
function startNeueWelt(nr) {
  neueWelt(nr);
  samenEl.value = nr;
  bergmannStart();
  zumBergmann();
  rekord = 0; letzteTiefe = -1;
  schaden.clear(); gegraben.length = 0;
  nimmRucksack(0); rucksack.fill(null); brocken.length = 0; fallenderKies.length = 0;
  lager.clear(); ofen.auftraege = []; ofen.uhr = 0; huepfendeBarren.length = 0;
  zeigeRucksack();
  nimmHacke(0); zeigeHacke();
  muenzen = 0; zeigeMuenzen();
  leitern = START_LEITERN; gesetzteLeitern.clear();
  fackeln = START_FACKELN; gesetzteFackeln.clear();
  holz = START_HOLZ; gebaut.clear(); treppeGedrueckt = false; zeigeBaumenue();
  stelleAufzug({});
  lampeNr = 0; gesehen.clear();
  entdeckt.clear(); AM_ANFANG_BEKANNT.forEach(a => entdeckt.add(a)); zeigeLegende(); leisteMessen();
  letzteSchicht = -1;
  schliesseLaden();
  zeigeInfo();
}
// Bei einer neuen Welt fängt alles von vorn an. Wer schon etwas erreicht hat, wird lieber gefragt.
function neueWeltErlaubt() {
  return (muenzen === 0 && hacke.nr === 0 && lampeNr === 0 && rucksackNr === 0 && lager.size === 0) ||
    confirm(`Neue Welt? Dann fängst du mit der Alten Hacke, dem Stoffbeutel, leerem Lager, 0 Münzen, ${START_LEITERN} Leitern und ${START_FACKELN} Fackeln von vorn an.`);
}
document.getElementById('neueWelt').onclick = () => { if (neueWeltErlaubt()) { startNeueWelt(1 + Math.floor(Math.random() * 99999)); speichere(false); } };
document.getElementById('zumBergmann').onclick = zumBergmann;
document.getElementById('zin').onclick = () => zoomeBei(W / 2, H / 2, 1.25);
document.getElementById('zout').onclick = () => zoomeBei(W / 2, H / 2, 0.8);
// Eigene Weltnummer eintippen: gleiche Nummer = gleiche Welt
samenEl.addEventListener('change', () => {
  const nr = Math.floor(Number(samenEl.value));
  if (nr >= 1 && nr <= 999999999 && neueWeltErlaubt()) { startNeueWelt(nr); speichere(false); } else samenEl.value = samen;
});
