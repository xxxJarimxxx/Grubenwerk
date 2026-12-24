// Grubenwerk – licht.js
// Dunkelheit unter Tage: Tageslicht nimmt mit der Tiefe ab, die Helmlampe und Fackeln leuchten,
// und Blöcke, die man einmal gesehen hat, bleiben schwach erkennbar.

let lampeNr = 0;                       // welche Lampe aus LAMPEN (daten.js) der Bergmann am Helm hat
const gesehen = new Map();             // Abschnittsnummer -> Uint8Array: 1 = diesen Block hat man schon gesehen

// ---------- Schon gesehen ----------
function istGesehen(x, y) {
  if (y < 0 || x < 0 || x >= WELT_BREITE) return true;
  const feld = gesehen.get(Math.floor(y / ABSCHNITT_HOEHE));
  return !!feld && feld[(y % ABSCHNITT_HOEHE) * WELT_BREITE + x] === 1;
}
function merkeGesehen(x, y) {
  if (y < 0 || x < 0 || x >= WELT_BREITE) return;
  const nr = Math.floor(y / ABSCHNITT_HOEHE);
  let feld = gesehen.get(nr);
  if (!feld) { feld = new Uint8Array(WELT_BREITE * ABSCHNITT_HOEHE); gesehen.set(nr, feld); }
  feld[(y % ABSCHNITT_HOEHE) * WELT_BREITE + x] = 1;
}

// ---------- Wie hell ist es? ----------
// Tageslicht: bis HELL_BIS Meter voll, dann immer weniger, ab DUNKEL_AB Meter gar keins
function tageslicht(y) {
  if (y < HELL_BIS) return 1;
  if (y >= DUNKEL_AB) return 0;
  return 1 - (y - HELL_BIS) / (DUNKEL_AB - HELL_BIS);
}
// Ein Licht: innen ganz hell, zum Rand hin weich dunkler
function lichtVon(dx, dy, radius) {
  const v = 1 - Math.hypot(dx, dy) / radius;
  return v <= 0 ? 0 : Math.min(1, v * 1.7);
}

// Alle Fackeln, die gerade zu sehen sind (für Licht und flackernde Flammen)
let sichtbareFackeln = [];

// Ein kleines Bild mit einem Pixel pro Block. Es wird groß und weich über die Welt gelegt.
const lichtBild = document.createElement('canvas');
const lichtCtx = lichtBild.getContext('2d');

function zeichneDunkelheit(links, rechts, oben, unten, zeit) {
  const x0 = Math.floor(links / BLOCK), x1 = Math.ceil(rechts / BLOCK);
  const y0 = Math.floor(oben / BLOCK), y1 = Math.ceil(unten / BLOCK);
  if (y1 < HELL_BIS) return;                              // ganz oben ist es überall hell
  const breite = x1 - x0 + 1, hoehe = y1 - y0 + 1;

  // Lichtquellen sammeln: die Helmlampe und alle Fackeln in der Nähe
  const b = bergmann;
  const quellen = [{ x: (b.x + BERGMANN_BREITE / 2) / BLOCK, y: (b.y + 8) / BLOCK, r: LAMPEN[lampeNr].radius }];
  sichtbareFackeln = [];
  for (const s of gesetzteFackeln) {
    const [fx, fy] = s.split(',').map(Number);
    if (fx < x0 - FACKEL_RADIUS || fx > x1 + FACKEL_RADIUS || fy < y0 - FACKEL_RADIUS || fy > y1 + FACKEL_RADIUS) continue;
    const flackern = 1 + 0.06 * Math.sin(zeit * 13 + fx * 3.1) * Math.sin(zeit * 7.3 + fy);
    quellen.push({ x: fx + 0.5, y: fy + 0.4, r: FACKEL_RADIUS * flackern });
    sichtbareFackeln.push([fx, fy]);
  }

  quellen.push(...aufzugLichter());                       // Lampen an den Haltestellen und in der Kabine
  // Helligkeit für jeden Block ausrechnen und als Durchsichtigkeit ins kleine Bild schreiben
  if (lichtBild.width !== breite || lichtBild.height !== hoehe) { lichtBild.width = breite; lichtBild.height = hoehe; }
  const bild = lichtCtx.createImageData(breite, hoehe), d = bild.data;
  for (let j = 0; j < hoehe; j++) {
    const y = y0 + j, tag = tageslicht(y);
    for (let i = 0; i < breite; i++) {
      const x = x0 + i;
      let hell = tag;
      for (const q of quellen) if (hell < 1) hell = Math.max(hell, lichtVon(x + 0.5 - q.x, y + 0.5 - q.y, q.r));
      if (hell > 0.35) merkeGesehen(x, y);
      else if (istGesehen(x, y)) hell = Math.max(hell, GESEHEN_HELL);
      const k = (j * breite + i) * 4;
      d[k] = 6; d[k + 1] = 4; d[k + 2] = 10; d[k + 3] = Math.round((1 - hell) * 255);
    }
  }
  lichtCtx.putImageData(bild, 0, 0);
  // Groß und weich über die Welt legen: jedes Pixel wird ein Block, die Übergänge verschwimmen
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(lichtBild, x0 * BLOCK, y0 * BLOCK, breite * BLOCK, hoehe * BLOCK);
  ctx.imageSmoothingEnabled = false;
}

// Flackernde Flammen der Fackeln, über der Dunkelheit gemalt
function zeichneFlammen(zeit) {
  for (const [fx, fy] of sichtbareFackeln) {
    const x = fx * BLOCK + 16, y = fy * BLOCK + 9;
    const f = Math.sin(zeit * 15 + fx * 2) * 1.5, h = 9 + Math.sin(zeit * 11 + fy * 3) * 2;
    const schein = ctx.createRadialGradient(x, y - 3, 1, x, y - 3, 22);
    schein.addColorStop(0, 'rgba(255,190,90,0.45)'); schein.addColorStop(1, 'rgba(255,150,60,0)');
    ctx.fillStyle = schein; ctx.fillRect(x - 22, y - 25, 44, 44);
    ctx.fillStyle = '#ff8a1f';
    ctx.beginPath(); ctx.moveTo(x - 5, y); ctx.quadraticCurveTo(x - 4 + f, y - h * 0.6, x + f, y - h);
    ctx.quadraticCurveTo(x + 4 + f, y - h * 0.6, x + 5, y); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffe27a';
    ctx.beginPath(); ctx.moveTo(x - 2.5, y); ctx.quadraticCurveTo(x - 2 + f * 0.6, y - h * 0.4, x + f * 0.6, y - h * 0.65);
    ctx.quadraticCurveTo(x + 2 + f * 0.6, y - h * 0.4, x + 2.5, y); ctx.closePath(); ctx.fill();
  }
}

// Ist dieser Block gerade im Dunkeln und noch nie gesehen? (Für die Info unten links)
const imDunkeln = (x, y) => tageslicht(y) < 0.35 && !istGesehen(x, y);
