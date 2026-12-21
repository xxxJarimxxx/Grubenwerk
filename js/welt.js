// Grubenwerk – welt.js
// Zufall mit Samen, Abschnitte, Blöcke lesen und setzen, Weltgenerator.

// ---------- Zufall mit Samen ----------
// Gleicher Samen = gleiche Zahlenfolge. So sieht dieselbe Welt jedes Mal gleich aus.
// (Das Verfahren heißt „mulberry32“.)
function zufallMitSamen(s) {
  return function () {
    s = (s + 0x6D2B79F5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Eine feste Zufallszahl (0 bis 1) für einen Block: immer dieselbe für x, y und k.
// Gut für Dinge, die nur gut aussehen sollen, z. B. Körnchen im Stein.
function streu(x, y, k) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(k + samen, 2246822519);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// ---------- Blöcke lesen und setzen ----------
function holeBlock(x, y) {
  if (x < 0 || x >= WELT_BREITE) return FELSWAND;   // links und rechts: unzerstörbare Felswand
  if (y < 0) return LUFT;                           // über der Grasnarbe: Himmel
  const nr = Math.floor(y / ABSCHNITT_HOEHE);
  if (!abschnitte.has(nr)) erzeugeAbschnitt(nr);   // fehlt der Abschnitt, entsteht er jetzt
  return abschnitte.get(nr)[(y % ABSCHNITT_HOEHE) * WELT_BREITE + x];
}

function setzeBlock(x, y, art) {
  if (x < 0 || x >= WELT_BREITE || y < 0) return;
  holeBlock(x, y);                                  // sorgt dafür, dass der Abschnitt da ist
  const nr = Math.floor(y / ABSCHNITT_HOEHE);
  abschnitte.get(nr)[(y % ABSCHNITT_HOEHE) * WELT_BREITE + x] = art;
  vergissAbschnittBild(nr);                         // Bild muss neu gezeichnet werden
}

// ---------- Weltgenerator ----------
// In welcher Schicht liegt dieser Block? Die Grenzen sind gewellt: mal ein paar Meter höher, mal tiefer.
const schichtGrenze = (n, x) => SCHICHT_DICKE * n + Math.round(3 * Math.sin(x * 0.25 + n * 2) + Math.sin(x * 0.7 + n));
function schichtNr(x, y) {
  let n = 0;
  while (n + 1 < SCHICHTEN.length && y >= schichtGrenze(n + 1, x)) n++;
  return n;
}
// Grundfarbe eines Erzblocks ist die Farbe des Gesteins seiner Schicht
const gesteinBei = (x, y) => BLOECKE[SCHICHTEN[schichtNr(x, y)].gestein];
// Wie hart ist der Block hier wirklich? Ein Erz ist mindestens so hart wie das Gestein drumherum.
function haerteBei(x, y, art) {
  const b = BLOECKE[art];
  if (!b.sprenkel) return b.haerte;
  return Math.max(b.haerte, gesteinBei(x, y).haerte);
}

// Bis zu welcher Tiefe reicht die Erde in dieser Spalte? Mal etwas tiefer, mal flacher.
function erdGrenze(x) {
  const r = streu(x, 0, 99);
  return ERDE_DICKE + (r < 0.3 ? 1 : 0) + (r < 0.08 ? 1 : 0);
}

// Kleine Mulden in der Wiese: hier liegt die Grasnarbe 1 oder 2 Blöcke tiefer.
// Neben der Startspalte und im Dorf gibt es keine, damit der Bergmann auf festem Boden beginnt
// und die Häuser gerade stehen.
const unterHaus = x => (x >= HAENDLER_SPALTE && x < HAENDLER_SPALTE + HAUS_BREITE) ||
  (x >= SCHMIED_SPALTE && x < SCHMIED_SPALTE + HAUS_BREITE);
function muldenTiefe(x) {
  for (let i = 0; i < MULDEN; i++) {
    const mitte = 3 + Math.floor(streu(i, 0, 200) * (WELT_BREITE - 6));
    if (Math.abs(mitte - START_SPALTE) < 4) continue;
    if (mitte >= HAENDLER_SPALTE - 3 && mitte <= SCHMIED_SPALTE + HAUS_BREITE + 2) continue;   // nicht im Dorf
    const breite = 1 + Math.floor(streu(i, 1, 201) * 2);
    if (Math.abs(x - mitte) <= breite - 1) return 1 + Math.floor(streu(i, 2, 202) * 2);
  }
  return 0;
}

function waehleBlock(x, y, zufall) {
  const mulde = muldenTiefe(x);
  if (y < mulde) return LUFT;
  if (y === 0 && unterHaus(x)) return FUNDAMENT;      // die Häuser stehen auf festem Stein
  if (y === mulde) return GRAS;
  if (y <= erdGrenze(x)) return ERDE;
  // Erze der Schicht auswürfeln, sonst ist es das Gestein der Schicht
  const schicht = SCHICHTEN[schichtNr(x, y)];
  const r = zufall();
  let summe = 0;
  for (const [art, anteil] of schicht.erze) {
    summe += anteil;
    if (r < summe) return y >= (BLOECKE[art].ab || 0) ? art : schicht.gestein;
  }
  return schicht.gestein;
}

// Ein Abschnitt entsteht immer gleich aus Samen und Abschnittsnummer.
function erzeugeAbschnitt(nr) {
  const zufall = zufallMitSamen(Math.imul(samen, 7919) + Math.imul(nr, 104729));
  const bloecke = new Uint8Array(WELT_BREITE * ABSCHNITT_HOEHE);
  for (let zeile = 0; zeile < ABSCHNITT_HOEHE; zeile++) {
    const y = nr * ABSCHNITT_HOEHE + zeile;
    for (let x = 0; x < WELT_BREITE; x++) bloecke[zeile * WELT_BREITE + x] = waehleBlock(x, y, zufall);
  }
  abschnitte.set(nr, bloecke);
}

// Neue Welt mit anderem Samen: alles Erzeugte vergessen
function neueWelt(neuerSamen) {
  samen = neuerSamen;
  abschnitte.clear();
  abschnittBilder.clear();
}
