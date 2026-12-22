// Grubenwerk – rucksack.js
// Brocken, die aus zerbrochenen Blöcken springen und in den Rucksack fliegen, der Rucksack selbst
// und das Glitzern der Erze in der Wand.

// Der Rucksack: eine Liste von Plätzen, jeder Platz ist leer (null) oder { art, anzahl }
let rucksackNr = 0;                                  // welcher Rucksack aus RUCKSAECKE (daten.js)
const rucksack = Array(RUCKSAECKE[0].plaetze).fill(null);
const stapelGroesse = () => RUCKSAECKE[rucksackNr].stapel;
// Einen anderen Rucksack umhängen: neue Plätze kommen leer dazu
function nimmRucksack(nr) {
  rucksackNr = nr;
  while (rucksack.length < RUCKSAECKE[nr].plaetze) rucksack.push(null);
  rucksack.length = RUCKSAECKE[nr].plaetze;
}
// Brocken: { x, y, vx, vy, art, zustand: 'springt' | 'liegt' | 'fliegt', uhr, drehung }
const brocken = [];

// ---------- Rucksack ----------
// Passt ein Brocken dieser Art noch hinein?
function hatPlatzFuer(art) {
  return rucksack.some(p => !p || (p.art === art && p.anzahl < stapelGroesse()));
}
// Erst einen passenden Stapel suchen, dann einen freien Platz. Gibt den Platz zurück (oder -1).
function legeInRucksack(art) {
  let i = rucksack.findIndex(p => p && p.art === art && p.anzahl < stapelGroesse());
  if (i < 0) i = rucksack.findIndex(p => !p);
  if (i < 0) return -1;
  if (rucksack[i]) rucksack[i].anzahl++; else rucksack[i] = { art, anzahl: 1 };
  return i;
}
// Was liegt im Rucksack? Gleiche Arten zusammengezählt, auch Stein und Erde: [{ art, anzahl }]
function rucksackInhalt() {
  const zaehler = new Map();
  for (const p of rucksack) if (p) zaehler.set(p.art, (zaehler.get(p.art) || 0) + p.anzahl);
  return [...zaehler].map(([art, anzahl]) => ({ art, anzahl }));
}
const rucksackVoll = () => rucksack.every(p => p && p.anzahl >= stapelGroesse());

// ---------- Brocken ----------
// Wird von graben.js aufgerufen, wenn ein Block zerbricht
function brockenFallenLassen(x, y, art) {
  const chance = BLOECKE[art].fund;
  if (!chance || Math.random() >= chance) return;
  brocken.push({ x: x * BLOCK + BLOCK / 2, y: y * BLOCK + BLOCK / 2, vx: (Math.random() - 0.5) * 80, vy: -180,
    art, zustand: 'springt', uhr: 0.35, drehung: Math.random() * 6 });
}

function bewegeBrocken(dt) {
  const b = bergmann, bx = b.x + BERGMANN_BREITE / 2, by = b.y + BERGMANN_HOEHE / 2;
  for (let i = brocken.length - 1; i >= 0; i--) {
    const k = brocken[i];
    k.uhr -= dt;
    if (k.zustand === 'fliegt') {
      // Zum Bergmann fliegen, immer schneller
      const dx = bx - k.x, dy = by - k.y, d = Math.hypot(dx, dy);
      const tempo = 200 + (0.6 - k.uhr) * 900;
      if (d < 10) {
        const platz = legeInRucksack(k.art);
        brocken.splice(i, 1);
        if (platz >= 0) { zeigeRucksack(platz); schwebeText(bx, b.y - 8, '+1 ' + BLOECKE[k.art].name, BLOECKE[k.art].sprenkel || '#e8e2d8'); }
        else k.zustand = 'liegt';
        continue;
      }
      k.x += dx / d * Math.min(d, tempo * dt); k.y += dy / d * Math.min(d, tempo * dt);
      continue;
    }
    // Springen und Liegen: Schwerkraft, bis der Brocken auf festem Boden landet
    k.vy = Math.min(k.vy + SCHWERKRAFT * 0.7 * dt, MAX_FALLTEMPO);
    k.x += k.vx * dt;
    if (istFest(Math.floor(k.x / BLOCK), Math.floor(k.y / BLOCK))) { k.x -= k.vx * dt; k.vx = 0; }
    k.y += k.vy * dt;
    if (istFest(Math.floor(k.x / BLOCK), Math.floor((k.y + 5) / BLOCK))) {
      k.y = Math.floor((k.y + 5) / BLOCK) * BLOCK - 5; k.vy = 0; k.vx *= 0.5;
    }
    k.drehung += k.vx * dt * 0.05;
    // Nach dem Hochspringen (oder wenn der Bergmann nah genug ist) fliegt er in den Rucksack
    const nah = Math.hypot(bx - k.x, by - k.y) < BLOCK * 1.6;
    if (k.uhr <= 0 && (k.zustand === 'springt' || nah)) {
      if (hatPlatzFuer(k.art)) { k.zustand = 'fliegt'; k.uhr = 0.6; }
      else {
        if (k.zustand === 'springt' || nah) meldung('Rucksack voll! Der Brocken bleibt liegen.');
        k.zustand = 'liegt'; k.uhr = 1.5;            // in 1,5 Sekunden noch einmal versuchen
      }
    }
  }
}

// Ein Brocken ist ein kleiner, schräg liegender Stein mit Erzkörnchen. Liegende Brocken blinken.
function zeichneBrocken(zeit) {
  for (const k of brocken) {
    const b = BLOECKE[k.art];
    if (k.zustand === 'liegt' && Math.sin(zeit * 8) < -0.3) continue;     // blinken
    ctx.save(); ctx.translate(k.x, k.y); ctx.rotate(k.drehung);
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(-5, -3, 12, 10);
    ctx.fillStyle = b.farbe; ctx.fillRect(-6, -5, 12, 10);
    ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(-6, -5, 12, 2);
    if (b.sprenkel) {
      ctx.fillStyle = b.sprenkel;
      ctx.fillRect(-4, -3, 4, 4); ctx.fillRect(1, 0, 4, 3);
      ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fillRect(-4, -3, 1.5, 1.5);
    }
    ctx.restore();
  }
}

// ---------- Glitzern ----------
// Erze in der Wand funkeln ab und zu kurz auf, damit man sie entdeckt.
function zeichneGlitzern(links, rechts, oben, unten, zeit) {
  const x0 = Math.max(0, Math.floor(links / BLOCK)), x1 = Math.min(WELT_BREITE - 1, Math.floor(rechts / BLOCK));
  const y0 = Math.max(0, Math.floor(oben / BLOCK)), y1 = Math.floor(unten / BLOCK);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const art = holeBlock(x, y), b = BLOECKE[art];
    if (!b.sprenkel && art !== TRUHE) continue;          // Erze und Schatztruhen funkeln
    const phase = (zeit * 0.35 + streu(x, y, 600)) % 1;           // jedes Erz funkelt zu einer anderen Zeit
    if (phase > 0.07) continue;
    const g = Math.sin(phase / 0.07 * Math.PI) * 6;              // wächst und schrumpft wieder
    const px = x * BLOCK + 6 + streu(x, y, 601) * 20, py = y * BLOCK + 6 + streu(x, y, 602) * 20;
    ctx.fillStyle = 'rgba(255,255,240,0.95)';
    ctx.fillRect(px - g, py - 0.75, g * 2, 1.5); ctx.fillRect(px - 0.75, py - g, 1.5, g * 2);
  }
}

// ---------- Rucksack-Leiste unten in der Mitte ----------
const rucksackEl = document.getElementById('rucksack');
function zeigeRucksack(neu) {
  const anzahl = rucksack.reduce((s, p) => s + (p ? p.anzahl : 0), 0);
  rucksackEl.classList.toggle('voll', rucksackVoll());
  rucksackEl.style.setProperty('--spalten', Math.min(rucksack.length, 12));
  rucksackEl.classList.toggle('gross', rucksack.length > 8);
  rucksackEl.innerHTML = `<div class="titel">${RUCKSAECKE[rucksackNr].name} <small>${anzahl} Brocken</small></div><div class="plaetze">` +
    rucksack.map((p, i) => {
      if (!p) return '<div class="platz leer"></div>';
      const b = BLOECKE[p.art];
      return `<div class="platz${i === neu ? ' neu' : ''}" title="${b.name}">
        <i${b.barren ? ' class="barren"' : ''} style="background:${b.farbe}">${b.sprenkel ? `<em style="background:${b.sprenkel}"></em>` : ''}</i>
        <b>${p.anzahl}</b><span>${b.name}</span></div>`;
    }).join('') + '</div>';
  zeigeHacke();                                       // Seil-Knopf, wenn der Rucksack voll ist
  if (typeof zeigeBaumenue === 'function') zeigeBaumenue();   // Steine im Rucksack = Treppen, die man bauen kann
  // Wie viel höher als eine Reihe ist der Rucksack? Knöpfe darüber rutschen mit hoch.
  const reihen = Math.ceil(rucksack.length / Number(getComputedStyle(rucksackEl.querySelector('.plaetze')).gridTemplateColumns.split(' ').length));
  const platz = rucksackEl.querySelector('.platz');
  document.documentElement.style.setProperty('--ruck-extra', ((reihen - 1) * (platz ? platz.offsetHeight + 4 : 0)) + 'px');
}
