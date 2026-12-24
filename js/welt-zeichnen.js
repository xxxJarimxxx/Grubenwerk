// Grubenwerk – welt-zeichnen.js
// Blöcke, Erze, Gras und Felswand zeichnen. Jeder Abschnitt wird einmal als Bild vorgezeichnet.

// ---------- Farbhilfen ----------
const hexZuRgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
const rgbText = (r, g, b) => `rgb(${Math.round(r)},${Math.round(g)},${Math.round(b)})`;
BLOECKE.forEach(b => { if (b.farbe) b.rgb = hexZuRgb(b.farbe); });

// ---------- Einen Block zeichnen ----------
// c = worauf gezeichnet wird, bx/by = linke obere Ecke in Pixeln, x/y = Lage in der Welt
function zeichneBlock(c, art, bx, by, x, y) {
  const b = BLOECKE[art];
  // Gegrabene Gänge bekommen einen dunklen Hintergrund, damit sie anders aussehen als Himmel
  if ((art === LUFT || art === LEITER || art === FACKEL || art === TRUHE || art === TREPPE_RECHTS || art === TREPPE_LINKS || art === STUETZE)
    && y >= muldenTiefe(x)) zeichneGang(c, bx, by, x, y);
  if (art === LEITER) zeichneLeiter(c, bx, by);
  if (art === TREPPE_RECHTS || art === TREPPE_LINKS) zeichneTreppe(c, bx, by, art === TREPPE_RECHTS);
  if (art === STUETZE) zeichneStuetze(c, bx, by);
  if (art === SCHACHT) zeichneSchacht(c, bx, by, y);
  if (art === FACKEL) zeichneFackelStiel(c, bx, by);
  if (art === TRUHE) zeichneTruhe(c, bx, by);
  if (art === LUFT && hoehleBei(x, y)) zeichneTropfsteine(c, bx, by, x, y);
  if (!b.farbe) return;                                     // Luft: nichts weiter zeichnen
  if (art === FUNDAMENT) { zeichneFundament(c, bx, by, x); return; }
  // Stein wird innerhalb seiner Schicht mit der Tiefe etwas dunkler
  const tiefe = art === ERDE || art === GRAS || art === FELSWAND ? 0
    : Math.min(SCHICHT_DICKE, Math.max(0, y - schichtNr(x, y) * SCHICHT_DICKE));
  const f = (1 - tiefe / SCHICHT_DICKE * 0.18) * (0.95 + streu(x, y, 1) * 0.1);
  // Erze liegen im Gestein ihrer Schicht
  const [r, g, bl] = b.sprenkel ? gesteinBei(x, y).rgb : b.rgb;
  c.fillStyle = rgbText(r * f, g * f, bl * f);
  c.fillRect(bx, by, BLOCK, BLOCK);

  // Körnchen, damit der Block nicht wie eine glatte Fläche aussieht
  for (let k = 0; k < 7; k++) {
    const sx = bx + 2 + Math.floor(streu(x, y, 10 + k) * (BLOCK - 7));
    const sy = by + 2 + Math.floor(streu(x, y, 20 + k) * (BLOCK - 6));
    c.fillStyle = streu(x, y, 30 + k) < 0.5 ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.16)';
    c.fillRect(sx, sy, 3 + Math.floor(streu(x, y, 40 + k) * 3), 2);
  }

  // Kanten: oben und links etwas heller, unten und rechts dunkler
  c.fillStyle = 'rgba(255,255,255,0.05)';
  c.fillRect(bx, by, BLOCK, 2); c.fillRect(bx, by, 2, BLOCK);
  c.fillStyle = 'rgba(0,0,0,0.13)';
  c.fillRect(bx, by + BLOCK - 2, BLOCK, 2); c.fillRect(bx + BLOCK - 2, by, 2, BLOCK);

  if (b.sprenkel) zeichneErz(c, b, bx, by, x, y);
  if (art === KIES) zeichneKies(c, bx, by, x, y);
  if (art === GRAS) zeichneGrasnarbe(c, bx, by, x);
}

// Hintergrund eines Gangs: dunkle Erde oder dunkler Fels, oben ein Schatten
function zeichneGang(c, bx, by, x, y) {
  const f = 0.92 + streu(x, y, 3) * 0.16;
  // Hintergrund = Farbe von Erde oder Gestein der Schicht, aber viel dunkler
  const [r, g, bl] = y <= erdGrenze(x) ? BLOECKE[ERDE].rgb : gesteinBei(x, y).rgb;
  c.fillStyle = rgbText(r * 0.45 * f, g * 0.45 * f, bl * 0.45 * f);
  c.fillRect(bx, by, BLOCK, BLOCK);
  for (let k = 0; k < 5; k++) {
    c.fillStyle = 'rgba(0,0,0,0.22)';
    c.fillRect(bx + 2 + Math.floor(streu(x, y, 110 + k) * (BLOCK - 7)), by + 2 + Math.floor(streu(x, y, 120 + k) * (BLOCK - 6)), 4, 2);
  }
  if (istFest(x, y - 1)) {     // Schatten unter der Decke
    c.fillStyle = 'rgba(0,0,0,0.3)'; c.fillRect(bx, by, BLOCK, 5);
  }
}

// Eine Leiter: zwei Holme und vier Sprossen
function zeichneLeiter(c, bx, by) {
  c.fillStyle = '#5a3a22';
  c.fillRect(bx + 6, by, 4, BLOCK); c.fillRect(bx + BLOCK - 10, by, 4, BLOCK);
  c.fillStyle = '#c08a4e';
  c.fillRect(bx + 7, by, 2, BLOCK); c.fillRect(bx + BLOCK - 9, by, 2, BLOCK);
  for (let s = 4; s < BLOCK; s += 8) {
    c.fillStyle = '#4a2e18'; c.fillRect(bx + 8, s + by + 1, BLOCK - 16, 3);
    c.fillStyle = '#d9a265'; c.fillRect(bx + 8, s + by, BLOCK - 16, 2);
  }
}

// Treppe: vier Steinstufen mit Holzkante. steigtRechts = die hohe Seite ist rechts
function zeichneTreppe(c, bx, by, steigtRechts) {
  const s = BLOCK / 4;
  for (let i = 0; i < 4; i++) {
    const x = steigtRechts ? bx + i * s : bx + BLOCK - (i + 1) * s, h = (i + 1) * s, y = by + BLOCK - h;
    c.fillStyle = '#8d877f'; c.fillRect(x, y, s, h);                          // Stein
    c.fillStyle = 'rgba(0,0,0,0.18)'; c.fillRect(x + (steigtRechts ? 0 : s - 2), y, 2, h);
    c.fillStyle = '#b07a42'; c.fillRect(x, y, s, 3);                          // Holzkante zum Drauftreten
    c.fillStyle = '#5a3a22'; c.fillRect(x, y + 3, s, 1);
  }
}
// Aufzugsschacht: dunkel, mit hölzernen Führungsschienen links und rechts; ganz unten ein Bretterboden
function zeichneSchacht(c, bx, by, y) {
  c.fillStyle = '#140e0a'; c.fillRect(bx, by, BLOCK, BLOCK);
  if (y === SCHACHT_UNTEN) {
    c.fillStyle = '#6b4325'; c.fillRect(bx, by, BLOCK, BLOCK);
    c.fillStyle = '#4a2e18'; for (let i = 0; i < 4; i++) c.fillRect(bx, by + i * 8 + 6, BLOCK, 2);
    return;
  }
  c.fillStyle = '#4a2e18'; c.fillRect(bx, by, 4, BLOCK); c.fillRect(bx + BLOCK - 4, by, 4, BLOCK);
  c.fillStyle = '#8a5a32'; c.fillRect(bx + 1, by, 2, BLOCK); c.fillRect(bx + BLOCK - 3, by, 2, BLOCK);
  if (y % 2 === 0) { c.fillStyle = '#2e1d10'; c.fillRect(bx + 4, by + 13, BLOCK - 8, 3); }
}
// Stützbalken: ein Pfosten mit Querholz unter der Decke und zwei schrägen Streben
function zeichneStuetze(c, bx, by) {
  c.fillStyle = '#5a3a22'; c.fillRect(bx + 12, by + 4, 8, BLOCK - 4);
  c.fillStyle = '#9a6a3c'; c.fillRect(bx + 13, by + 4, 4, BLOCK - 4);
  c.fillStyle = '#6b4325'; c.fillRect(bx, by, BLOCK, 6);
  c.fillStyle = '#a8743f'; c.fillRect(bx, by, BLOCK, 2);
  c.strokeStyle = '#6b4325'; c.lineWidth = 3;
  c.beginPath(); c.moveTo(bx + 4, by + 6); c.lineTo(bx + 13, by + 15); c.moveTo(bx + BLOCK - 4, by + 6); c.lineTo(bx + 19, by + 15); c.stroke();
}

// Fackel an der Wand: Halter und Holzstiel (die Flamme flackert und wird in licht.js gemalt)
function zeichneFackelStiel(c, bx, by) {
  c.fillStyle = '#3b3f45'; c.fillRect(bx + 12, by + 22, 8, 3);       // eiserner Halter
  c.fillStyle = '#6b4325'; c.fillRect(bx + 14, by + 10, 4, 14);      // Stiel
  c.fillStyle = '#2b1a10'; c.fillRect(bx + 13, by + 8, 6, 4);        // verkohlter Kopf
}

// Tropfsteine: von der Höhlendecke hängen Zapfen, vom Boden wachsen Kegel
function zeichneTropfsteine(c, bx, by, x, y) {
  const [r, g, bl] = gesteinBei(x, y).rgb;
  c.fillStyle = rgbText(r * 0.85, g * 0.85, bl * 0.85);
  if (istFest(x, y - 1) && streu(x, y, 130) < 0.45) {           // Zapfen an der Decke
    const px = bx + 6 + streu(x, y, 132) * 18, l = 8 + streu(x, y, 133) * 14, w = 4 + streu(x, y, 134) * 4;
    c.beginPath(); c.moveTo(px - w, by); c.lineTo(px + w, by); c.lineTo(px, by + l); c.closePath(); c.fill();
  }
  if (istFest(x, y + 1) && streu(x, y, 131) < 0.3) {            // Kegel am Boden
    const px = bx + 6 + streu(x, y, 135) * 18, l = 6 + streu(x, y, 136) * 10, w = 4 + streu(x, y, 137) * 4;
    c.beginPath(); c.moveTo(px - w, by + BLOCK); c.lineTo(px + w, by + BLOCK); c.lineTo(px, by + BLOCK - l); c.closePath(); c.fill();
  }
}

// Kies: runde Kiesel in verschiedenen Grautönen
function zeichneKies(c, bx, by, x, y) {
  for (let k = 0; k < 9; k++) {
    const px = bx + 4 + streu(x, y, 140 + k) * 24, py = by + 4 + streu(x, y, 150 + k) * 24, g = 3 + streu(x, y, 160 + k) * 3;
    const h = 110 + streu(x, y, 170 + k) * 70;
    c.fillStyle = rgbText(h, h * 0.95, h * 0.88);
    c.beginPath(); c.ellipse(px, py, g, g * 0.8, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.25)'; c.fillRect(px - g * 0.4, py - g * 0.5, 2, 1.5);
  }
}

// Schatztruhe: Holzkiste mit goldenen Beschlägen und Schloss
function zeichneTruhe(c, bx, by) {
  c.fillStyle = '#6b4325'; c.fillRect(bx + 5, by + 14, 22, 18);          // Kasten
  c.fillStyle = '#8a5a32'; c.fillRect(bx + 5, by + 10, 22, 8);           // Deckel
  c.fillStyle = '#a06a3a'; c.fillRect(bx + 5, by + 10, 22, 2);
  c.fillStyle = '#f2c230';
  c.fillRect(bx + 5, by + 17, 22, 2);                                    // Goldband
  c.fillRect(bx + 8, by + 10, 2, 22); c.fillRect(bx + 22, by + 10, 2, 22);
  c.fillRect(bx + 14, by + 16, 4, 5);                                    // Schloss
  c.fillStyle = '#4a2e18'; c.fillRect(bx + 15, by + 18, 2, 2);
}

// Fundament unter den Häusern: gemauerte Steine mit Mörtelfugen
function zeichneFundament(c, bx, by, x) {
  c.fillStyle = '#5b544c'; c.fillRect(bx, by, BLOCK, BLOCK);            // Mörtel
  for (let reihe = 0; reihe < 3; reihe++) {
    const versatz = (reihe + x) % 2 ? -8 : 0;
    for (let sx = versatz; sx < BLOCK; sx += 16) {
      const l = Math.max(bx, bx + sx + 1), r = Math.min(bx + BLOCK, bx + sx + 15);
      const hell = 0.9 + streu(x * 7 + sx, reihe, 90) * 0.2;
      c.fillStyle = rgbText(141 * hell, 132 * hell, 120 * hell);
      c.fillRect(l, by + reihe * 11 + 1, r - l, 9);
      c.fillStyle = 'rgba(255,255,255,0.15)'; c.fillRect(l, by + reihe * 11 + 1, r - l, 2);
    }
  }
}

// Erzkörnchen: kleine Klumpen mit Glanzpunkt und Schatten
function zeichneErz(c, b, bx, by, x, y) {
  const n = 4 + Math.floor(streu(x, y, 50) * 3);
  for (let k = 0; k < n; k++) {
    const g = 5 + Math.floor(streu(x, y, 60 + k) * 4);      // Größe des Klumpens
    const sx = bx + 3 + Math.floor(streu(x, y, 70 + k) * (BLOCK - g - 6));
    const sy = by + 3 + Math.floor(streu(x, y, 80 + k) * (BLOCK - g - 6));
    c.fillStyle = 'rgba(0,0,0,0.35)';
    c.fillRect(sx + 1, sy + 1, g, g);                        // Schatten
    c.fillStyle = b.sprenkel;
    c.fillRect(sx, sy, g, g);
    c.fillStyle = 'rgba(255,255,255,0.45)';
    c.fillRect(sx + 1, sy + 1, 2, 2);                        // Glanzpunkt
  }
}

// Grünes Gras oben auf dem Erdblock, mit gezackter Unterkante
function zeichneGrasnarbe(c, bx, by, x) {
  c.fillStyle = '#4f8f34';
  c.fillRect(bx, by, BLOCK, 7);
  for (let i = 0; i < BLOCK; i += 4) {
    const t = 2 + Math.floor(streu(x, i, 5) * 5);
    c.fillRect(bx + i, by + 7, 4, t);
  }
  c.fillStyle = '#6cb446';
  c.fillRect(bx, by, BLOCK, 3);
}

// ---------- Abschnittsbilder ----------
// Jeder Abschnitt wird einmal auf ein eigenes kleines Canvas gemalt. Beim Zeichnen
// des Spiels kopieren wir nur noch diese Bilder – das geht sehr schnell.
const abschnittBilder = new Map();
function abschnittBild(nr) {
  let bild = abschnittBilder.get(nr);
  if (bild) return bild;
  bild = document.createElement('canvas');
  bild.width = WELT_BREITE * BLOCK; bild.height = ABSCHNITT_HOEHE * BLOCK;
  const c = bild.getContext('2d');
  for (let zeile = 0; zeile < ABSCHNITT_HOEHE; zeile++) {
    const y = nr * ABSCHNITT_HOEHE + zeile;
    for (let x = 0; x < WELT_BREITE; x++) zeichneBlock(c, holeBlock(x, y), x * BLOCK, zeile * BLOCK, x, y);
  }
  abschnittBilder.set(nr, bild);
  return bild;
}
function vergissAbschnittBild(nr) { abschnittBilder.delete(nr); }

// ---------- Felswand links und rechts ----------
// Die Felswand ist überall gleich, darum ein Muster aus 4 × 4 Blöcken, das sich wiederholt.
// Das Randmuster zeigt Gras und Erde neben der Welt, damit die Landschaft weitergeht.
let wandMuster = null, randMuster = null;
function macheMuster() {
  const kachel = (zeilen, artFuer) => {
    const k = document.createElement('canvas');
    k.width = 4 * BLOCK; k.height = zeilen * BLOCK;
    const c = k.getContext('2d');
    for (let y = 0; y < zeilen; y++) for (let x = 0; x < 4; x++) zeichneBlock(c, artFuer(y), x * BLOCK, y * BLOCK, x - 10, y);
    return k;
  };
  wandMuster = ctx.createPattern(kachel(4, () => FELSWAND), 'repeat');
  randMuster = ctx.createPattern(kachel(ERDE_DICKE + 1, y => (y === 0 ? GRAS : ERDE)), 'repeat-x');
}
