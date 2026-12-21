// Grubenwerk – hoehle.js
// Was in Höhlen passiert: lockerer Kies fällt herunter, und Schatztruhen warten auf Finder.

// ---------- Fallender Kies ----------
// Ist unter einem Kiesblock plötzlich Luft, löst er sich und fällt, bis er wieder aufliegt.
// Trifft er den Bergmann, zerbröselt er auf seinem Helm.
const fallenderKies = [];        // { x: Spalte, y: Pixel von oben, vy }

// Wird aufgerufen, wenn unter (x, y) etwas weggenommen wurde
function pruefeKies(x, y) {
  if (holeBlock(x, y) !== KIES || holeBlock(x, y + 1) !== LUFT) return;
  setzeBlock(x, y, LUFT);
  gegraben.push([x, y]);
  fallenderKies.push({ x, y: y * BLOCK, vy: 0 });
  schwebeText(x * BLOCK + BLOCK / 2, y * BLOCK, 'Rumms!', '#d8cbb8');
  pruefeKies(x, y - 1);                                   // liegt noch mehr Kies darüber? Der fällt mit.
}

function bewegeKies(dt) {
  const b = bergmann;
  for (let n = fallenderKies.length - 1; n >= 0; n--) {
    const k = fallenderKies[n];
    k.vy = Math.min(k.vy + SCHWERKRAFT * dt, MAX_FALLTEMPO);
    k.y += k.vy * dt;
    const kx = k.x * BLOCK;
    // Trifft er den Bergmann? Dann zerbröselt er.
    if (kx < b.x + BERGMANN_BREITE && kx + BLOCK > b.x && k.y < b.y + BERGMANN_HOEHE && k.y + BLOCK > b.y) {
      krumelWolke(kx + BLOCK / 2, k.y + BLOCK / 2, BLOECKE[KIES], 18);
      schwebeText(b.x + BERGMANN_BREITE / 2, b.y - 6, 'Autsch!', '#ffb3a3');
      meldung('Kies ist von der Decke gefallen und auf deinem Helm zerbröselt!');
      fallenderKies.splice(n, 1);
      continue;
    }
    // Liegt er wieder auf? Alles außer Luft trägt ihn – auch Leitern, Fackeln und Truhen.
    const zeile = Math.floor((k.y + BLOCK) / BLOCK);
    if (holeBlock(k.x, zeile) !== LUFT) {
      const ziel = zeile - 1;
      setzeBlock(k.x, ziel, KIES);
      gegraben.push([k.x, ziel, KIES]);                   // merken, damit er nach dem Neuladen auch dort liegt
      krumelWolke(kx + BLOCK / 2, ziel * BLOCK + BLOCK, BLOECKE[KIES], 8);
      fallenderKies.splice(n, 1);
    }
  }
}
function zeichneFallendenKies() {
  for (const k of fallenderKies) {
    zeichneBlock(ctx, KIES, k.x * BLOCK, k.y, k.x, 7);
  }
}

// ---------- Schatztruhen ----------
// Läuft der Bergmann in eine Truhe, springt sie auf: Münzen oder ein Häufchen des besten Erzes der Schicht.
function pruefeTruhen() {
  const b = bergmann;
  const x0 = Math.floor(b.x / BLOCK), x1 = Math.floor((b.x + BERGMANN_BREITE) / BLOCK);
  const y0 = Math.floor(b.y / BLOCK), y1 = Math.floor((b.y + BERGMANN_HOEHE) / BLOCK);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (holeBlock(x, y) === TRUHE) oeffneTruhe(x, y);
}
function oeffneTruhe(x, y) {
  setzeBlock(x, y, LUFT);
  gegraben.push([x, y]);
  const mx = x * BLOCK + BLOCK / 2, my = y * BLOCK + BLOCK / 2;
  funken(mx, my, 30);
  // Welches ist das wertvollste Erz, das es in dieser Tiefe schon gibt?
  const erze = SCHICHTEN[schichtNr(x, y)].erze.map(([art]) => art).filter(art => y >= (BLOECKE[art].ab || 0));
  const bestes = erze.sort((a, c) => BLOECKE[c].wert - BLOECKE[a].wert)[0];
  if (bestes !== undefined && Math.random() < 0.4) {
    const anzahl = 2 + Math.floor(Math.random() * 3);
    for (let n = 0; n < anzahl; n++) brockenFallenLassen(x, y, bestes);
    entdecke(bestes);
    schwebeText(mx, my - 12, `${anzahl} × ${BLOECKE[bestes].name}!`, BLOECKE[bestes].sprenkel);
    meldung(`Schatztruhe! Darin lagen ${anzahl} Brocken ${BLOECKE[bestes].name}.`, true);
  } else {
    const summe = Math.round((20 + y * 0.8) * (0.7 + Math.random() * 0.6));
    muenzen += summe;
    zeigeMuenzen(true);
    schwebeText(mx, my - 12, `+${summe}`, '#ffd34d');
    meldung(`Schatztruhe! Darin lagen ${summe} Münzen.`, true);
  }
}
