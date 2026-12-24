// Grubenwerk – aufzug.js
// Der Aufzug: die Kabine im Schacht, der Förderturm darüber, die Haltestellen und das Aufzugsfenster.
// Der Schacht selbst (Blockart SCHACHT) entsteht in welt.js zusammen mit der Welt.

const schachtX = AUFZUG_SPALTE * BLOCK;           // linker Rand des Schachts in Pixeln
const schachtMitte = schachtX + BLOCK / 2;
const TURM_HOEHE = 180;                           // so hoch über dem Gras dreht sich das Seilrad
const haltY = h => h.zeile * BLOCK;               // dort steht die Kabine an einer Haltestelle (oberer Rand)

// Die Kabine: y = oberer Rand in Pixeln, v = Tempo, ziel = Haltestelle, zu der sie fährt (oder null)
const kabine = { y: haltY(HALTESTELLEN[0]), v: 0, ziel: null, mitfahrer: false, einsteigen: null };
let aufzugTempo = 1;                              // Nummer in AUFZUG_TEMPI
let kabinenFarbe = 0;                             // Nummer in KABINEN_FARBEN
let radWinkel = 0;                                // so weit hat sich das Seilrad gedreht
const AUFZUG_ORT = { name: 'Aufzug', knopf: 'Zum Aufzug' };   // für den Knopf unten (wie bei den Häusern)

// ---------- Wo ist die Kabine? ----------
// Füllt die Kabine gerade diese Zeile? Dort ist der Schacht offen (istFest in bergmann.js fragt danach).
const kabineBei = y => y >= Math.floor(kabine.y / BLOCK) && y <= Math.floor((kabine.y + BLOCK - 0.001) / BLOCK);
// An welcher Haltestelle steht die Kabine? null, solange sie fährt.
const kabinenHalt = () => kabine.ziel ? null : HALTESTELLEN.find(h => Math.abs(haltY(h) - kabine.y) < 0.5) || null;
// Ragt der Bergmann in die Kabine hinein?
const inDerKabine = b => b.x < schachtX + BLOCK && b.x + BERGMANN_BREITE > schachtX &&
  b.y < kabine.y + BLOCK && b.y + BERGMANN_HOEHE > kabine.y;
// An welcher Haltestelle steht der Bergmann (in der Kabine oder auf dem Absatz daneben)?
function haltestelleAmBergmann() {
  if (kabine.mitfahrer) return kabine.ziel;
  const b = bergmann, abstand = Math.abs((b.x + BERGMANN_BREITE / 2) / BLOCK - (AUFZUG_SPALTE + 0.5));
  if (abstand > ABSATZ_BREITE + 0.5) return null;
  return HALTESTELLEN.find(h => fussZeile(b) === h.zeile) || null;
}

// ---------- Fahren ----------
function losfahren(halt, mit) {
  kabine.ziel = halt; kabine.v = 0; kabine.mitfahrer = mit;
  if (mit) { schliesseLaden(); meldung(`Abfahrt! Nächster Halt: ${halt.name}`, true); }
  zeigeHandelnKnopf();
}
// Im Aufzugsfenster eine Haltestelle angetippt: einsteigen (dahin laufen) und losfahren
function fahreZu(halt) {
  const hier = haltestelleAmBergmann();
  if (kabine.ziel || !hier || kabinenHalt() !== hier || halt === hier) return;
  if (inDerKabine(bergmann) && Math.abs(bergmann.x + BERGMANN_BREITE / 2 - schachtMitte) < 3) losfahren(halt, true);
  else { kabine.einsteigen = halt; schliesseLaden(); }
}
// Die leere Kabine zur eigenen Haltestelle holen
function rufeAufzug() {
  const hier = haltestelleAmBergmann();
  if (kabine.ziel || !hier || kabinenHalt() === hier) return;
  losfahren(hier, false);
  schliesseLaden();
  meldung('Der Aufzug kommt!', true);
}
function ankommen() {
  const halt = kabine.ziel, mit = kabine.mitfahrer;
  kabine.y = haltY(halt); kabine.ziel = null; kabine.v = 0; kabine.mitfahrer = false;
  if (mit) meldung(halt.zeile < 0 ? 'Oben! Tageslicht – Glück auf!' : `${halt.name}. Alles aussteigen!`, true);
  else if (haltestelleAmBergmann() === halt) meldung('Der Aufzug ist da. Steig ein!', true);
  zeigeHandelnKnopf();
  if (offenerLaden === 'aufzug') zeigeLaden();
}

// Jede Runde der Spielschleife, bevor sich der Bergmann bewegt.
// Gibt true zurück, wenn der Bergmann gerade mitfährt – dann bewegt er sich nicht selbst.
function aktualisiereAufzug(dt, e) {
  const b = bergmann;
  // Einsteigen: bis in die Mitte der Kabine laufen, dann geht es los
  if (kabine.einsteigen) {
    const mitte = b.x + BERGMANN_BREITE / 2;
    if (kabinenHalt() !== haltestelleAmBergmann() || e.richtung || e.springen) kabine.einsteigen = null;   // weggelaufen
    else if (Math.abs(mitte - schachtMitte) < 3 && b.amBoden) { losfahren(kabine.einsteigen, true); kabine.einsteigen = null; }
    else e.richtung = mitte < schachtMitte ? 1 : -1;
  }
  // Fällt oder läuft er in die fahrende Kabine, fährt er mit
  if (kabine.ziel && !kabine.mitfahrer && inDerKabine(b)) kabine.mitfahrer = true;
  const faehrtMit = kabine.mitfahrer;
  if (kabine.ziel) {
    const t = AUFZUG_TEMPI[aufzugTempo], weg = haltY(kabine.ziel) - kabine.y;
    // sanft anfahren und vor der Haltestelle rechtzeitig bremsen
    kabine.v = Math.min(t.v, kabine.v + t.anfahren * dt, Math.sqrt(2 * t.anfahren * Math.abs(weg)));
    const schritt = Math.max(kabine.v, 12) * dt;
    radWinkel += Math.sign(weg) * Math.min(schritt, Math.abs(weg)) / 16;
    if (Math.abs(weg) <= schritt) ankommen();
    else kabine.y += Math.sign(weg) * schritt;
  }
  if (!faehrtMit) return false;
  // Mitfahren: er steht in der Mitte der Kabine und bewegt sich mit ihr
  b.x = schachtMitte - BERGMANN_BREITE / 2;
  b.y = kabine.y + BLOCK - BERGMANN_HOEHE - 0.01;
  b.vx = 0; b.vy = 0; b.amBoden = true; b.amLeiter = false; b.aufTreppe = false;
  e.richtung = 0; e.springen = false; e.runter = false;
  return true;
}

// ---------- Licht ----------
// Die Lampe an jeder Haltestelle unten und ein Lämpchen in der Kabine (für licht.js)
function aufzugLichter() {
  const l = HALTESTELLEN.filter(h => h.zeile >= 0).map(h => ({ x: AUFZUG_SPALTE - 1, y: h.zeile + 0.3, r: 4.5 }));
  l.push({ x: AUFZUG_SPALTE + 0.5, y: kabine.y / BLOCK + 0.4, r: 2.2 });
  return l;
}

// ---------- Zeichnen ----------
function zeichneAufzug(zeit) {
  const c = ctx;
  zeichneFoerderturm();
  // das Seil vom Rad bis zur Kabine
  c.strokeStyle = '#1e1e1e'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(schachtMitte, -TURM_HOEHE); c.lineTo(schachtMitte, kabine.y - 4); c.stroke();
  for (const h of HALTESTELLEN) zeichneHaltestelle(h);
  zeichneKabine(zeit);
  // Hüpfender Pfeil über der Haltestelle, an der er steht
  if (naheTuer === 'aufzug' && !offenerLaden && !kabine.ziel) {
    const h = haltestelleAmBergmann();
    if (h) {
      const y = haltY(h) - 12 - Math.abs(Math.sin(zeit * 5)) * 6;
      c.fillStyle = '#f2b63d'; c.strokeStyle = '#3a281b'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(schachtMitte - 9, y - 10); c.lineTo(schachtMitte + 9, y - 10); c.lineTo(schachtMitte, y); c.closePath();
      c.fill(); c.stroke();
    }
  }
}

// Förderturm: Holzgerüst mit Seilrad oben, daneben die Seiltrommel, von der das Seil kommt
function zeichneFoerderturm() {
  const c = ctx, oben = -TURM_HOEHE, links = schachtX - 30, rechts = schachtX + BLOCK + 30;
  const balken = (x1, y1, x2, y2, breite) => {
    c.lineWidth = breite + 2; c.strokeStyle = '#3a2414'; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
    c.lineWidth = breite; c.strokeStyle = '#8a5a32'; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
  };
  c.lineCap = 'round';
  balken(links, 0, schachtMitte - 10, oben + 14, 6);          // zwei schräge Beine
  balken(rechts, 0, schachtMitte + 10, oben + 14, 6);
  for (const t of [0.3, 0.62]) {                              // Querbalken
    const y = oben * t + 14 * t;
    const l = links + (schachtMitte - 10 - links) * t, r = rechts + (schachtMitte + 10 - rechts) * t;
    balken(l, y, r, y, 4);
  }
  balken(links + 6, -4, schachtMitte + 6, oben * 0.3 + 4, 3); // Kreuzstreben
  balken(rechts - 6, -4, schachtMitte - 6, oben * 0.3 + 4, 3);
  balken(schachtMitte - 22, oben + 14, schachtMitte + 22, oben + 14, 5);   // Bühne unter dem Rad
  c.lineCap = 'butt';
  // Seiltrommel unten am linken Turmbein, das Seil läuft schräg hinauf zum Rad
  const tx = schachtX - 18, ty = -22;
  c.strokeStyle = '#1e1e1e'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(tx, ty - 10); c.lineTo(schachtMitte - 16, oben); c.stroke();
  c.fillStyle = '#5a3a22'; c.fillRect(tx - 16, ty - 2, 32, 18);
  zeichneRad(tx, ty, 11, -radWinkel * 1.6);
  zeichneRad(schachtMitte - 8, oben, 17, radWinkel);
  // Schild am Turm
  c.fillStyle = '#8a5a32'; c.fillRect(schachtMitte - 44, oben + 40, 88, 22);
  c.strokeStyle = '#4a2e18'; c.lineWidth = 2; c.strokeRect(schachtMitte - 44, oben + 40, 88, 22);
  c.fillStyle = '#f6ecd9'; c.font = '800 13px "Alegreya Sans", sans-serif';
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText('Förderturm', schachtMitte, oben + 51);
}
// Ein Rad mit Speichen, das sich um winkel gedreht hat
function zeichneRad(x, y, r, winkel) {
  const c = ctx;
  c.strokeStyle = '#2c2f33'; c.lineWidth = 4;
  c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.stroke();
  c.strokeStyle = '#6c737b'; c.lineWidth = 2;
  c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.stroke();
  c.beginPath();
  for (let i = 0; i < 3; i++) {
    const w = winkel + i * Math.PI / 3;
    c.moveTo(x - Math.cos(w) * r, y - Math.sin(w) * r); c.lineTo(x + Math.cos(w) * r, y + Math.sin(w) * r);
  }
  c.stroke();
  c.fillStyle = '#f2b63d'; c.fillRect(x - 2, y - 2, 4, 4);
}

// Haltestelle: geschlossene Tür (oder Klappe oben), wenn die Kabine nicht da ist; unten Lampe und Schild
function zeichneHaltestelle(h) {
  const c = ctx, y = haltY(h), da = kabinenHalt() === h;
  if (h.zeile < 0) {
    if (!da && !(kabine.ziel && kabineBei(0))) {               // Holzklappe über dem Schacht
      c.fillStyle = '#6b4325'; c.fillRect(schachtX, -3, BLOCK, 4);
      c.fillStyle = '#a8743f'; for (let i = 0; i < 4; i++) c.fillRect(schachtX + 1 + i * 8, -3, 6, 2);
    }
    return;
  }
  if (!da) {                                                   // Gittertür aus Eisen
    c.fillStyle = '#3b3f45';
    for (let i = 0; i < 5; i++) c.fillRect(schachtX + 4 + i * 6, y + 2, 2, BLOCK - 3);
    c.fillRect(schachtX + 2, y + 3, BLOCK - 4, 2); c.fillRect(schachtX + 2, y + BLOCK - 6, BLOCK - 4, 2);
  }
  // Grubenlampe an der Decke des Absatzes
  const lx = (AUFZUG_SPALTE - 1) * BLOCK + BLOCK / 2;
  c.fillStyle = '#2c2f33'; c.fillRect(lx - 1, y, 2, 6); c.fillRect(lx - 5, y + 6, 10, 3);
  c.fillStyle = '#ffe27a'; c.fillRect(lx - 3, y + 9, 6, 6);
  // Schild mit der Tiefe
  const sx = (AUFZUG_SPALTE + 2) * BLOCK + BLOCK / 2;
  c.fillStyle = '#8a5a32'; c.fillRect(sx - 20, y + 3, 40, 15);
  c.strokeStyle = '#4a2e18'; c.lineWidth = 2; c.strokeRect(sx - 20, y + 3, 40, 15);
  c.fillStyle = '#f6ecd9'; c.font = '800 11px "Alegreya Sans", sans-serif';
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(`${h.zeile + 1} m`, sx, y + 11);
}

// Die Kabine: Rahmen in der gewählten Farbe, Rückwand durchscheinend, damit man den Bergmann sieht
function zeichneKabine(zeit) {
  const c = ctx, x = schachtX, y = kabine.y, farbe = KABINEN_FARBEN[kabinenFarbe].farbe;
  c.fillStyle = farbe; c.globalAlpha = 0.45; c.fillRect(x + 2, y, BLOCK - 4, BLOCK); c.globalAlpha = 1;
  c.fillStyle = '#2a1a10'; c.fillRect(x, y - 5, BLOCK, 6); c.fillRect(x, y + BLOCK - 1, BLOCK, 5);
  c.fillStyle = farbe;
  c.fillRect(x + 1, y - 4, BLOCK - 2, 4); c.fillRect(x + 1, y + BLOCK, BLOCK - 2, 3);   // Dach und Boden
  c.fillRect(x, y, 3, BLOCK); c.fillRect(x + BLOCK - 3, y, 3, BLOCK);                    // Seitenstangen
  c.fillStyle = '#3b3f45'; c.fillRect(schachtMitte - 4, y - 8, 8, 4);                  // Bügel fürs Seil
  c.fillStyle = '#ffe27a'; c.fillRect(schachtMitte - 2, y, 4, 2);                       // Lämpchen
  // Raketentempo: Flammen auf der Seite, von der sie wegfährt
  if (kabine.ziel && AUFZUG_TEMPI[aufzugTempo].rakete && kabine.v > 250) {
    const hoch = haltY(kabine.ziel) < kabine.y, fy = hoch ? y + BLOCK + 3 : y - 8;
    for (let i = 0; i < 3; i++) {
      const lang = 10 + Math.sin(zeit * 40 + i * 2) * 4 + i * 3;
      c.fillStyle = i === 2 ? '#ffe27a' : i === 1 ? '#ff8a1f' : '#e0401e';
      const breite = 14 - i * 4;
      c.beginPath();
      c.moveTo(schachtMitte - breite / 2, fy); c.lineTo(schachtMitte + breite / 2, fy);
      c.lineTo(schachtMitte, fy + (hoch ? lang : -lang)); c.closePath(); c.fill();
    }
  }
}

// ---------- Aufzugsfenster ----------
const haltBild = '<svg class="leiterbild" viewBox="0 0 20 24" aria-hidden="true"><path d="M2 2h16v20H2z" fill="#8a5a32"/><path d="M5 5h10v14H5z" fill="#2a1a10"/><path d="M9 0h2v5H9z" fill="#3b3f45"/></svg>';
function aufzugFenster() {
  const hier = haltestelleAmBergmann(), da = kabinenHalt();
  const zeilen = HALTESTELLEN.map((h, i) => {
    let rechts;
    if (kabine.ziel) rechts = h === kabine.ziel ? '<span class="hast">fährt hin …</span>' : '';
    else if (h === hier && da === hier) rechts = '<span class="hast">Hier bist du</span>';
    else if (h === hier) rechts = '<button type="button" data-aktion="aufzugRufen">Aufzug rufen</button>';
    else if (da === hier) rechts = `<button type="button" data-aktion="aufzugFahren" data-nr="${i}">Hinfahren</button>`;
    else rechts = '<span class="alt">erst rufen</span>';
    const wo = h.zeile < 0 ? 'an der Oberfläche' : `${h.zeile + 1} m tief`;
    return `<li class="${h === hier ? 'jetzt' : ''}">${haltBild}<span class="name">${h.name}<small>${wo}</small></span>${rechts}</li>`;
  }).join('');
  const sagt = kabine.ziel ? 'Die Kabine ist unterwegs.'
    : da === hier ? 'Wohin soll es gehen? Tipp eine Haltestelle an.'
    : 'Die Kabine ist gerade woanders. Ruf sie her!';
  const tempi = AUFZUG_TEMPI.map((t, i) =>
    `<button type="button" data-aktion="aufzugTempo" data-nr="${i}" class="${i === aufzugTempo ? 'an' : ''}">${t.rakete ? '🚀 ' : ''}${t.name}</button>`).join('');
  const farben = KABINEN_FARBEN.map((f, i) =>
    `<button type="button" data-aktion="kabinenFarbe" data-nr="${i}" class="farbe${i === kabinenFarbe ? ' an' : ''}" style="background:${f.farbe}" aria-label="${f.name}"></button>`).join('');
  return `${kopf('Aufzug')}<p class="sagt">${sagt}</p>
    <ul class="waren">${zeilen}</ul>
    <h3>Tempo</h3><div class="wahl">${tempi}</div>
    <h3>Farbe der Kabine</h3><div class="wahl">${farben}</div>`;
}
function waehleAufzugTempo(nr) {
  aufzugTempo = nr;
  if (AUFZUG_TEMPI[nr].rakete) meldung('Raketentempo! Gut festhalten!', true);
}

// ---------- Speichern und neue Welt ----------
function aufzugStand() {
  const halt = kabine.ziel || kabinenHalt() || HALTESTELLEN[0];
  return { halt: HALTESTELLEN.indexOf(halt), tempo: aufzugTempo, farbe: kabinenFarbe };
}
// g = gespeicherter Stand (oder {} für eine neue Welt: Kabine oben, Tempo und Farbe bleiben)
function stelleAufzug(g) {
  const halt = HALTESTELLEN[g.halt] || HALTESTELLEN[0];
  Object.assign(kabine, { y: haltY(halt), v: 0, ziel: null, mitfahrer: false, einsteigen: null });
  if (AUFZUG_TEMPI[g.tempo]) aufzugTempo = g.tempo;
  if (KABINEN_FARBEN[g.farbe]) kabinenFarbe = g.farbe;
}
