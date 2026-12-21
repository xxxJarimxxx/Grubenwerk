// Grubenwerk – start.js
// Spielschleife und Spielstart.

// ---------- Spielschleife: Bergmann bewegen, Kamera nachziehen, neu zeichnen ----------
let letzteZeit = performance.now(), spielzeit = 0, infoUhr = 0;
function loop(jetzt) {
  const dt = Math.max(0, Math.min(0.1, (jetzt - letzteZeit) / 1000));   // nie negativ, nie zu groß
  letzteZeit = jetzt; spielzeit += dt;
  const e = eingabe();
  autoLeitern(e);                                      // Leiterbau: beim Hochklettern Leitern setzen
  e.hoch = e.springen;                                 // nach oben drücken = auch nach oben graben
  if (e.springen && deckeUeberKopf(bergmann) && (bergmann.amBoden || bergmann.amLeiter)) e.springen = false;   // Fels über dem Kopf: hacken statt springen
  bewegeBergmann(bergmann, dt, e);
  aktualisiereGraben(dt, e);
  aktualisiereDorf();
  kameraFolgen(dt);
  draw(spielzeit);
  infoUhr += dt;
  if (infoUhr > 0.5) { infoUhr = 0; zeigeInfo(); }     // zweimal pro Sekunde die Info auffrischen
  requestAnimationFrame(loop);
}

// ---------- Start ----------
// gespeichert = was beim Neuladen der Seite erhalten bleiben soll (Weltnummer, Bergmann, Kamera)
function starte(gespeichert) {
  resize();
  leisteMessen();
  macheMuster();
  zeigeLegende();
  if (gespeichert && gespeichert.samen) {
    neueWelt(gespeichert.samen);
    for (const g of gespeichert.gegraben || []) { setzeBlock(g[0], g[1], g[2] ?? LUFT); gegraben.push(g); }   // auch gelandeter Kies
    if (gespeichert.hacke) { nimmHacke(Math.min(gespeichert.hacke.nr || 0, HACKEN.length - 1)); hacke.haltbarkeit = Math.min(hacke.maxHaltbarkeit, gespeichert.hacke.haltbarkeit ?? hacke.maxHaltbarkeit); }
    muenzen = gespeichert.muenzen || 0;
    for (const a of gespeichert.entdeckt || []) entdeckt.add(a);
    fackeln = gespeichert.fackeln ?? START_FACKELN;
    for (const s of gespeichert.gesetzteFackeln || []) {
      const [x, y] = s.split(',').map(Number);
      if (holeBlock(x, y) === LUFT) { setzeBlock(x, y, FACKEL); gesetzteFackeln.add(s); }
    }
    lampeNr = Math.min(gespeichert.lampeNr || 0, LAMPEN.length - 1);
    // Gegrabene Gänge und ihre Wände gelten als schon gesehen
    for (const [x, y] of gegraben) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) merkeGesehen(x + dx, y + dy);
    leitern = gespeichert.leitern ?? START_LEITERN;
    for (const s of gespeichert.gesetzteLeitern || []) {
      const [x, y] = s.split(',').map(Number);
      if (holeBlock(x, y) === LUFT) { setzeBlock(x, y, LEITER); gesetzteLeitern.add(s); }
    }
    (gespeichert.rucksack || []).forEach((p, i) => { if (i < RUCKSACK_PLAETZE) rucksack[i] = p; });
    Object.assign(cam, gespeichert.cam);
    if (gespeichert.bergmann) Object.assign(bergmann, gespeichert.bergmann);
    if (!gespeichert.bergmann || stoesstAn(bergmann)) bergmannStart();
    rekord = gespeichert.rekord || 0;
  } else { bergmannStart(); kameraStart(); }
  kameraBegrenzen();
  samenEl.value = samen;
  zeigeInfo();
  zeigeHacke();
  zeigeRucksack();
  zeigeMuenzen();
  zeigeBaumenue();
  zeigeLegende(); leisteMessen();                      // Legende erst jetzt: gespeicherte Entdeckungen sind geladen
  requestAnimationFrame(loop);
}
addEventListener('resize', () => { resize(); leisteMessen(); kameraBegrenzen(); });

const hot = window.claude && window.claude.hot;
if (hot) hot.snapshot(() => ({ samen, cam: { x: cam.x, y: cam.y, zoom: cam.zoom },
  bergmann: { x: bergmann.x, y: bergmann.y, blick: bergmann.blick }, rekord,
  gegraben, hacke: { nr: hacke.nr, haltbarkeit: hacke.haltbarkeit }, rucksack, muenzen,
  leitern, gesetzteLeitern: [...gesetzteLeitern], entdeckt: [...entdeckt],
  fackeln, gesetzteFackeln: [...gesetzteFackeln], lampeNr }));
if (hot && hot.ready) hot.ready(starte); else starte(hot && hot.data);
