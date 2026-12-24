// Grubenwerk – bergmann.js
// Der Bergmann: Laufen, Springen, Schwerkraft, Zusammenstöße mit Blöcken und wie er aussieht.

// x / y = linke obere Ecke seines Kastens in Pixeln, vx / vy = Geschwindigkeit
// blick = 1 schaut nach rechts, -1 nach links; schritt zählt für die Beine beim Laufen
// schwung = 1 direkt nach einem Hackenschlag, läuft dann auf 0 zurück
const bergmann = { x: 0, y: 0, vx: 0, vy: 0, blick: 1, amBoden: false, amLeiter: false, anDecke: false, aufTreppe: false, schritt: 0, schwung: 0, schlagNachUnten: false };

// In welcher Spalte steht der Bergmann (gemessen an seiner Mitte), in welcher Zeile sind seine Füße?
const spalteVon = (b = bergmann) => Math.floor((b.x + BERGMANN_BREITE / 2) / BLOCK);
const fussZeile = (b = bergmann) => Math.floor((b.y + BERGMANN_HOEHE - 1) / BLOCK);

function bergmannStart() {
  // Gleich neben der Startspalte einen Platz suchen, wo die Grasnarbe noch fest ist (nicht weggegraben)
  let spalte = START_SPALTE;
  for (let d = 0; d < WELT_BREITE; d++) {
    if (istFest(START_SPALTE + d, 0)) { spalte = START_SPALTE + d; break; }
    if (istFest(START_SPALTE - d, 0) && START_SPALTE - d >= 0) { spalte = START_SPALTE - d; break; }
  }
  bergmann.x = spalte * BLOCK + (BLOCK - BERGMANN_BREITE) / 2;
  bergmann.y = -BERGMANN_HOEHE - 0.01;              // steht auf der Grasnarbe
  bergmann.vx = 0; bergmann.vy = 0; bergmann.blick = 1;
}

// In welcher Tiefe stehen seine Füße? (0 = auf der Grasnarbe)
const bergmannTiefe = () => Math.max(0, Math.floor((bergmann.y + BERGMANN_HOEHE + 1) / BLOCK));

// ---------- Zusammenstöße ----------
// Der Aufzugsschacht ist fest, nur dort nicht, wo gerade die Kabine ist (aufzug.js)
const istFest = (x, y) => { const art = holeBlock(x, y); return art === SCHACHT ? !kabineBei(y) : BLOECKE[art].fest; };

// Steckt der Kasten des Bergmanns in einem festen Block?
function stoesstAn(b) {
  const x0 = Math.floor(b.x / BLOCK), x1 = Math.floor((b.x + BERGMANN_BREITE - 0.001) / BLOCK);
  const y0 = Math.floor(b.y / BLOCK), y1 = Math.floor((b.y + BERGMANN_HOEHE - 0.001) / BLOCK);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (istFest(x, y)) return true;
  return false;
}

// ---------- Leitern ----------
// Hängt er an einer Leiter? Geprüft wird in der Spalte seiner Mitte, auf Bauch- und Fußhöhe.
function anLeiter(b) {
  const x = spalteVon(b);
  return holeBlock(x, Math.floor((b.y + BERGMANN_HOEHE / 2) / BLOCK)) === LEITER ||
    holeBlock(x, Math.floor((b.y + BERGMANN_HOEHE - 2) / BLOCK)) === LEITER;
}
// Steht er oben auf der obersten Sprosse einer Leiter? Dann trägt sie ihn wie Boden.
function obenAufLeiter(b) {
  const x = spalteVon(b), fuss = b.y + BERGMANN_HOEHE;
  const zeile = Math.round(fuss / BLOCK);
  return Math.abs(fuss - zeile * BLOCK) < 1.5 && holeBlock(x, zeile) === LEITER && holeBlock(x, zeile - 1) !== LEITER;
}

// ---------- Treppen ----------
// Eine Treppe füllt ein halbes Dreieck. Wo genau ist ihr Boden unter dem Bergmann?
// Gemessen wird am höchsten Punkt unter seinem Kasten, darum stößt er oben nicht an die nächste Stufe.
// Gibt die Höhe in Pixeln zurück oder null, wenn unter ihm keine Treppe ist.
const TREPPE_STUFE = 14;       // so hoch steigt er auf einer Treppe auf einmal (Pixel)
const TREPPE_HAFT = 10;        // so weit „klebt“ er beim Hinuntergehen an der Treppe, statt zu hüpfen
function treppenBoden(b) {
  const links = b.x, rechts = b.x + BERGMANN_BREITE, fuss = b.y + BERGMANN_HOEHE;
  const x0 = Math.floor(links / BLOCK), x1 = Math.floor((rechts - 0.001) / BLOCK);
  const y0 = Math.floor((fuss - TREPPE_STUFE) / BLOCK), y1 = Math.floor((fuss + TREPPE_HAFT) / BLOCK);
  let boden = null;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const art = holeBlock(x, y);
    if (art !== TREPPE_RECHTS && art !== TREPPE_LINKS) continue;
    // wie weit ragt der Kasten in die Treppe hinein – von der niedrigen Seite aus gemessen?
    const hinein = art === TREPPE_RECHTS ? Math.min(rechts, (x + 1) * BLOCK) - x * BLOCK : (x + 1) * BLOCK - Math.max(links, x * BLOCK);
    const hoehe = (y + 1) * BLOCK - Math.max(0, Math.min(BLOCK, hinein));
    if (boden === null || hoehe < boden) boden = hoehe;
  }
  return boden;
}

// ---------- Bewegen ----------
// eingabe.richtung: -1 links, 0 stehen, 1 rechts;  eingabe.springen: true/false
function bewegeBergmann(b, dt, eingabe) {
  const warAmBoden = b.amBoden, warAufTreppe = b.aufTreppe;
  b.aufTreppe = false;
  // sanft anlaufen und abbremsen (in der Luft etwas träger), auf Treppen schneller
  const ziel = eingabe.richtung * LAUF_TEMPO * (warAufTreppe ? TREPPEN_TEMPO : 1);
  b.vx += (ziel - b.vx) * Math.min(1, dt * (b.amBoden ? 14 : 6));
  if (eingabe.richtung) b.blick = eingabe.richtung;
  b.amLeiter = anLeiter(b);
  b.anDecke = false;
  if (b.amLeiter) {
    // An der Leiter gibt es keine Schwerkraft: hoch und runter klettert er
    b.vy = eingabe.springen ? -KLETTER_TEMPO : eingabe.runter ? KLETTER_TEMPO : 0;
    if (b.vy && !eingabe.richtung) {                     // beim Klettern in die Mitte der Leiter rutschen
      const soll = spalteVon(b) * BLOCK + (BLOCK - BERGMANN_BREITE) / 2;
      b.x += (soll - b.x) * Math.min(1, dt * 10);
    }
  } else {
    if (eingabe.springen && b.amBoden) { b.vy = -SPRUNG_KRAFT; b.amBoden = false; }
    b.vy = Math.min(b.vy + SCHWERKRAFT * dt, MAX_FALLTEMPO);
  }

  // In kleinen Schritten bewegen, damit er bei hohem Tempo nicht durch einen Block rutscht
  const schritte = Math.max(1, Math.ceil(Math.max(Math.abs(b.vx), Math.abs(b.vy)) * dt / 10));
  const t = dt / schritte;
  b.amBoden = false;
  // Notbremse: Steckt er irgendwie im Gestein, setzen wir ihn sicher nach oben.
  if (stoesstAn(b)) { bergmannStart(); return; }
  for (let i = 0; i < schritte; i++) {
    // erst waagerecht ...
    b.x += b.vx * t;
    // Auf einer Treppe: an der Kante zur nächsten Stufe ein paar Pixel hochsteigen statt anzustoßen
    let gestiegen = 0;
    if (b.vx !== 0 && warAmBoden && stoesstAn(b) && treppenBoden(b) !== null) {
      while (gestiegen < 8 && stoesstAn(b)) { b.y -= 1; gestiegen++; }
      if (stoesstAn(b)) { b.y += gestiegen; gestiegen = 0; }
    }
    if (b.vx !== 0 && stoesstAn(b)) {
      if (b.vx > 0) b.x = Math.floor((b.x + BERGMANN_BREITE) / BLOCK) * BLOCK - BERGMANN_BREITE - 0.01;
      else b.x = (Math.floor(b.x / BLOCK) + 1) * BLOCK + 0.01;
      b.vx = 0;
    }
    // ... dann senkrecht. So bleibt er nie in einer Wand stecken.
    const fussVorher = b.y + BERGMANN_HOEHE;
    b.y += b.vy * t;
    // Von oben auf eine Leiter fallen: die oberste Sprosse trägt ihn (außer er will runter)
    if (b.vy > 0 && !eingabe.runter) {
      const x = spalteVon(b), zeile = Math.floor((b.y + BERGMANN_HOEHE) / BLOCK);
      if (fussVorher <= zeile * BLOCK + 0.01 && holeBlock(x, zeile) === LEITER && holeBlock(x, zeile - 1) !== LEITER) {
        b.y = zeile * BLOCK - BERGMANN_HOEHE - 0.01; b.vy = 0; b.amBoden = true;
      }
    }
    if (stoesstAn(b)) {
      if (b.vy > 0) { b.y = Math.floor((b.y + BERGMANN_HOEHE) / BLOCK) * BLOCK - BERGMANN_HOEHE - 0.01; b.amBoden = true; }
      else { b.y = (Math.floor(b.y / BLOCK) + 1) * BLOCK + 0.01; b.anDecke = true; }   // Kopf an der Decke
      b.vy = 0;
    }
    // Auf einer Treppe: die Füße stehen auf ihrem schrägen Boden
    if (b.vy >= 0) {
      const boden = treppenBoden(b), fuss = b.y + BERGMANN_HOEHE;
      if (boden !== null && fuss >= boden - (warAmBoden || b.amBoden ? TREPPE_HAFT : 0) && fuss <= boden + TREPPE_STUFE) {
        b.y = boden - BERGMANN_HOEHE - 0.01;
        if (stoesstAn(b)) b.y = fuss - BERGMANN_HOEHE;           // Kopf würde anstoßen: lieber nicht
        else { b.vy = 0; b.amBoden = true; b.aufTreppe = true; }
      }
    }
  }
  // Prüfen, ob direkt unter den Füßen Boden ist (auch wenn er gerade still steht)
  if (!b.amBoden) {
    b.y += 1; b.amBoden = stoesstAn(b); b.y -= 1;
    if (!b.amBoden && !eingabe.runter && obenAufLeiter(b)) b.amBoden = true;
  }
  // Beine bewegen sich nur, wenn er auf dem Boden läuft oder klettert
  if (b.amBoden && Math.abs(b.vx) > 10) b.schritt += Math.abs(b.vx) * dt * 0.09;
  else if (b.amLeiter && b.vy) b.schritt += Math.abs(b.vy) * dt * 0.09;
  else b.schritt = 0;
}

// ---------- Zeichnen ----------
// Der Bergmann wird aus einfachen Formen gemalt. Die Farben stehen in daten.js.
function zeichneBergmann(b) {
  const f = BERGMANN_FARBEN;
  const bein = Math.sin(b.schritt) * 3.5;               // Beine pendeln beim Laufen
  const wippen = Math.abs(Math.sin(b.schritt)) * 1;      // Körper wippt ein wenig
  ctx.save();
  ctx.translate(b.x + BERGMANN_BREITE / 2, b.y - wippen);
  ctx.scale(b.blick, 1);                                 // nach links schauen = gespiegelt malen

  // Lichtschein der Helmlampe
  const schein = ctx.createRadialGradient(10, 5, 1, 10, 5, 26);
  schein.addColorStop(0, 'rgba(255,240,160,0.55)'); schein.addColorStop(1, 'rgba(255,240,160,0)');
  ctx.fillStyle = schein; ctx.fillRect(-4, -20, 44, 50);

  // Beine und Stiefel (hinteres Bein etwas dunkler)
  ctx.fillStyle = '#463627'; ctx.fillRect(-4 - bein, 20, 4, 7);
  ctx.fillStyle = f.stiefel; ctx.fillRect(-5 - bein, 26, 6, 4 + wippen);
  ctx.fillStyle = f.hose; ctx.fillRect(0 + bein, 20, 4, 7);
  ctx.fillStyle = f.stiefel; ctx.fillRect(0 + bein, 26, 6, 4 + wippen);

  // Körper mit Hosenträgern und Gürtel
  ctx.fillStyle = f.hemd; ctx.fillRect(-6, 12, 12, 10);
  ctx.fillStyle = f.hose; ctx.fillRect(-6, 18, 12, 4);
  ctx.fillRect(-4, 12, 2, 6); ctx.fillRect(2, 12, 2, 6);

  // Arm, der beim Laufen gegen das Bein schwingt, mit der Spitzhacke in der Hand
  const arm = b.schwung > 0 ? 0 : -bein * 0.8;
  zeichneSpitzhacke(b, arm);
  ctx.fillStyle = '#335c94'; ctx.fillRect(-2 + arm, 13, 4, 7);
  ctx.fillStyle = f.haut; ctx.fillRect(-2 + arm, 19, 4, 3);

  // Kopf mit Auge und Nase
  ctx.fillStyle = f.haut; ctx.fillRect(-5, 4, 10, 9);
  ctx.fillStyle = f.auge; ctx.fillRect(2, 7, 2, 2);
  ctx.fillStyle = '#d99c75'; ctx.fillRect(5, 8, 2, 2);

  // Helm mit Krempe und Lampe
  ctx.fillStyle = f.helm;
  ctx.beginPath(); ctx.arc(0, 5, 6.5, Math.PI, 0); ctx.fill();
  ctx.fillRect(-8, 4, 16, 2);
  ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(-8, 5, 16, 1);
  ctx.fillStyle = f.lampe; ctx.fillRect(4, 0, 3, 3);
  ctx.restore();
}

// Die Spitzhacke: in Ruhe über der Schulter, beim Schlag erst nach hinten ausholen, dann zuschlagen.
// winkel 0 = Stiel zeigt nach oben, positive Winkel drehen nach vorne.
function zeichneSpitzhacke(b, arm) {
  let winkel = -0.5;
  if (b.schwung > 0) {
    const p = 1 - b.schwung;                                   // 0 = Schlag beginnt, 1 = fertig
    const ende = b.schlagNachUnten ? 2.6 : 1.7;
    winkel = p < 0.35 ? -0.5 - p / 0.35 * 1.0 : -1.5 + Math.min(1, (p - 0.35) / 0.25) * (ende + 1.5);
  }
  ctx.save();
  ctx.translate(arm, 20); ctx.rotate(winkel);
  ctx.fillStyle = '#8a5a32'; ctx.fillRect(-1.5, -17, 3, 19);   // Holzstiel
  ctx.fillStyle = HACKEN[hacke.nr].kopf;                      // Kopf mit zwei Spitzen, Farbe je nach Hacke
  ctx.beginPath(); ctx.moveTo(-9, -15); ctx.lineTo(0, -19); ctx.lineTo(10, -14); ctx.lineTo(0, -16); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c9ced1'; ctx.fillRect(-2, -19, 4, 4);
  ctx.restore();
}
